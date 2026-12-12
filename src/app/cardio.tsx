import { Ionicons } from "@expo/vector-icons";
import * as Location from "expo-location";
import { router, useFocusEffect } from "expo-router";
import { Accelerometer } from "expo-sensors";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import {
  SesionCardio,
  eliminarSesionCardio,
  obtenerSesionesCardio,
  registrarSesionCardio,
} from "../services/api";

type Estado = "detenido" | "activo" | "pausado";

function calcularDistancia(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number,
) {
  const radianes = (valor: number) => (valor * Math.PI) / 180;

  const diferenciaLat = radianes(lat2 - lat1);
  const diferenciaLon = radianes(lon2 - lon1);

  const a =
    Math.sin(diferenciaLat / 2) ** 2 +
    Math.cos(radianes(lat1)) *
      Math.cos(radianes(lat2)) *
      Math.sin(diferenciaLon / 2) ** 2;

  const c = 2 * Math.asin(Math.sqrt(Math.min(1, a)));

  return 6371000 * c;
}

function formatearTiempo(segundos: number) {
  const horas = Math.floor(segundos / 3600);
  const minutos = Math.floor((segundos % 3600) / 60);
  const restantes = segundos % 60;

  return [horas, minutos, restantes]
    .map((valor) => String(valor).padStart(2, "0"))
    .join(":");
}

export default function CardioScreen() {
  const { token } = useAuth();

  const [estado, setEstado] = useState<Estado>("detenido");
  const [pasos, setPasos] = useState(0);
  const [segundos, setSegundos] = useState(0);
  const [distancia, setDistancia] = useState(0);
  const [gps, setGps] = useState("Desactivado");
  const [error, setError] = useState("");
  const [iniciando, setIniciando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [cargando, setCargando] = useState(true);
  const [eliminando, setEliminando] = useState<string | null>(null);
  const [sesiones, setSesiones] = useState<SesionCardio[]>([]);

  const pasosRef = useRef(0);
  const distanciaRef = useRef(0);
  const tiempoAcumulado = useRef(0);
  const inicioTramo = useRef(0);
  const ultimoPaso = useRef(0);
  const magnitudAnterior = useRef(1);
  const operacion = useRef(false);

  const ultimaUbicacion = useRef<Location.LocationObject | null>(null);

  const cargarHistorial = useCallback(async () => {
    setCargando(true);
    setError("");

    try {
      if (!token) {
        throw new Error("No hay una sesión activa.");
      }

      const respuesta = await obtenerSesionesCardio(token);

      setSesiones(respuesta.sesiones);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo cargar el historial.",
      );
    } finally {
      setCargando(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      void cargarHistorial();
    }, [cargarHistorial]),
  );

  function obtenerSegundos() {
    const tiempoActivo =
      inicioTramo.current > 0 ? Date.now() - inicioTramo.current : 0;

    return Math.floor((tiempoAcumulado.current + tiempoActivo) / 1000);
  }

  useEffect(() => {
    if (estado !== "activo") return;

    const intervalo = setInterval(() => {
      setSegundos(obtenerSegundos());
    }, 250);

    return () => clearInterval(intervalo);
  }, [estado]);

  useEffect(() => {
    if (estado !== "activo") return;

    let cancelado = false;

    let suscripcionGPS: Location.LocationSubscription | null = null;

    let suscripcionSensor: ReturnType<typeof Accelerometer.addListener> | null =
      null;

    ultimaUbicacion.current = null;
    magnitudAnterior.current = 1;
    ultimoPaso.current = 0;

    async function activarSensores() {
      try {
        const disponible = await Accelerometer.isAvailableAsync();

        if (cancelado) return;

        if (disponible) {
          Accelerometer.setUpdateInterval(100);

          suscripcionSensor = Accelerometer.addListener(({ x, y, z }) => {
            if (cancelado) return;

            const magnitud = Math.sqrt(x * x + y * y + z * z);

            const ahora = Date.now();

            if (
              magnitud > 1.25 &&
              magnitudAnterior.current <= 1.25 &&
              ahora - ultimoPaso.current > 350
            ) {
              ultimoPaso.current = ahora;

              pasosRef.current += 1;

              setPasos(pasosRef.current);
            }

            magnitudAnterior.current = magnitud;
          });
        }
      } catch {
        if (!cancelado) {
          setError("El contador de pasos no está disponible.");
        }
      }
    }

    async function activarGPS() {
      try {
        const permiso = await Location.getForegroundPermissionsAsync();

        if (cancelado) return;

        if (!permiso.granted) {
          setGps("Sin permiso");
          return;
        }

        const servicios = await Location.hasServicesEnabledAsync();

        if (cancelado) return;

        if (!servicios) {
          setGps("Ubicación desactivada");
          return;
        }

        setGps("Buscando ubicación");

        const suscripcion = await Location.watchPositionAsync(
          {
            accuracy: Location.Accuracy.High,
            timeInterval: 2000,
            distanceInterval: 3,
          },
          (ubicacion) => {
            if (cancelado) return;

            const precision = ubicacion.coords.accuracy;

            if (precision == null || precision > 20) {
              setGps("Buscando precisión");
              return;
            }

            setGps("Activo");

            const anterior = ultimaUbicacion.current;

            if (!anterior) {
              ultimaUbicacion.current = ubicacion;
              return;
            }

            const metros = calcularDistancia(
              anterior.coords.latitude,
              anterior.coords.longitude,
              ubicacion.coords.latitude,
              ubicacion.coords.longitude,
            );

            const tiempo = (ubicacion.timestamp - anterior.timestamp) / 1000;

            if (tiempo <= 0) return;

            if (metros / tiempo > 12) {
              ultimaUbicacion.current = ubicacion;
              return;
            }

            if (metros >= 5) {
              distanciaRef.current += metros;

              setDistancia(distanciaRef.current);

              ultimaUbicacion.current = ubicacion;
            }
          },
        );

        if (cancelado) {
          suscripcion.remove();
        } else {
          suscripcionGPS = suscripcion;
        }
      } catch {
        if (!cancelado) {
          setGps("No disponible");
        }
      }
    }

    void activarSensores();
    void activarGPS();

    return () => {
      cancelado = true;

      suscripcionGPS?.remove();
      suscripcionSensor?.remove();

      ultimaUbicacion.current = null;
    };
  }, [estado]);

  function mostrarMensaje(mensaje: string) {
    if (Platform.OS === "web") {
      window.alert(mensaje);
    } else {
      Alert.alert("Gym Ejercicios", mensaje);
    }
  }

  async function iniciarSesionCardio() {
    if (operacion.current) return;

    operacion.current = true;

    setIniciando(true);
    setError("");

    try {
      const permiso = await Location.requestForegroundPermissionsAsync();

      setGps(permiso.granted ? "Buscando ubicación" : "Sin permiso");
    } catch {
      setGps("No disponible");
    } finally {
      pasosRef.current = 0;
      distanciaRef.current = 0;
      tiempoAcumulado.current = 0;
      inicioTramo.current = Date.now();

      setPasos(0);
      setSegundos(0);
      setDistancia(0);
      setEstado("activo");
      setIniciando(false);

      operacion.current = false;
    }
  }

  function pausarSesion() {
    if (inicioTramo.current > 0) {
      tiempoAcumulado.current += Date.now() - inicioTramo.current;
    }

    inicioTramo.current = 0;

    setSegundos(obtenerSegundos());
    setEstado("pausado");
    setGps("En pausa");
  }

  function continuarSesion() {
    if (operacion.current) return;

    inicioTramo.current = Date.now();

    ultimaUbicacion.current = null;

    setEstado("activo");
    setGps("Buscando ubicación");
  }

  async function finalizarSesion() {
    if (operacion.current) return;

    if (estado === "activo") {
      pausarSesion();
    }

    const duracion = obtenerSegundos();

    if (duracion < 1) {
      setError("La sesión debe durar al menos un segundo.");
      return;
    }

    if (!token) {
      setError("No hay una sesión activa.");
      return;
    }

    operacion.current = true;

    setGuardando(true);
    setError("");

    try {
      const respuesta = await registrarSesionCardio(token, {
        pasos: pasosRef.current,
        duracion_segundos: duracion,
        distancia_metros: Math.round(distanciaRef.current * 100) / 100,
      });

      setSesiones((actuales) => [respuesta.sesion, ...actuales]);

      setEstado("detenido");
      setGps("Desactivado");

      pasosRef.current = 0;
      distanciaRef.current = 0;
      tiempoAcumulado.current = 0;
      inicioTramo.current = 0;

      setPasos(0);
      setSegundos(0);
      setDistancia(0);

      mostrarMensaje("Sesión de cardio guardada correctamente.");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo guardar la sesión.",
      );
    } finally {
      setGuardando(false);

      operacion.current = false;
    }
  }

  async function borrarSesion(id: string) {
    if (!token || eliminando) return;

    setEliminando(id);
    setError("");

    try {
      await eliminarSesionCardio(token, id);

      setSesiones((actuales) => actuales.filter((sesion) => sesion.id !== id));
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo eliminar la sesión.",
      );
    } finally {
      setEliminando(null);
    }
  }

  function confirmarEliminar(id: string) {
    if (Platform.OS === "web") {
      if (window.confirm("¿Deseas eliminar esta sesión?")) {
        void borrarSesion(id);
      }
    } else {
      Alert.alert("Eliminar sesión", "¿Deseas eliminar esta sesión?", [
        {
          text: "Cancelar",
          style: "cancel",
        },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: () => void borrarSesion(id),
        },
      ]);
    }
  }

  function volver() {
    if (guardando || iniciando) return;

    if (estado === "detenido") {
      router.back();
      return;
    }

    if (Platform.OS === "web") {
      if (
        window.confirm("La sesión actual no se ha guardado. ¿Deseas salir?")
      ) {
        router.back();
      }
    } else {
      Alert.alert(
        "Sesión sin guardar",
        "¿Deseas salir sin guardar el entrenamiento?",
        [
          {
            text: "Cancelar",
            style: "cancel",
          },
          {
            text: "Salir",
            style: "destructive",
            onPress: () => router.back(),
          },
        ],
      );
    }
  }

  const velocidad = segundos > 0 ? (distancia / segundos) * 3.6 : 0;

  const distanciaTotal = sesiones.reduce(
    (total, sesion) => total + sesion.distancia_metros,
    0,
  );

  const pasosTotales = sesiones.reduce(
    (total, sesion) => total + sesion.pasos,
    0,
  );

  const tiempoTotal = sesiones.reduce(
    (total, sesion) => total + sesion.duracion_segundos,
    0,
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity
        style={styles.back}
        onPress={volver}
        disabled={guardando || iniciando}
      >
        <Ionicons name="arrow-back" size={24} color="#FFFFFF" />

        <Text style={styles.backText}>Volver</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <Ionicons name="fitness" size={48} color="#A855F7" />

        <Text style={styles.title}>Cardio y distancia</Text>

        <Text style={styles.subtitle}>Registra tu actividad física</Text>
      </View>

      <View style={styles.timerCard}>
        <Ionicons name="timer-outline" size={32} color="#A855F7" />

        <Text style={styles.timer}>{formatearTiempo(segundos)}</Text>

        <Text style={styles.timerLabel}>Tiempo de entrenamiento</Text>

        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor:
                  estado === "activo"
                    ? "#4ADE80"
                    : estado === "pausado"
                      ? "#FBBF24"
                      : "#A1A1AA",
              },
            ]}
          />

          <Text style={styles.statusText}>
            {estado === "activo"
              ? "Entrenamiento activo"
              : estado === "pausado"
                ? "Entrenamiento pausado"
                : "Sin entrenamiento activo"}
          </Text>
        </View>
      </View>

      <View style={styles.statsGrid}>
        {[
          {
            icon: "footsteps-outline" as const,
            valor: String(pasos),
            titulo: "Pasos",
          },
          {
            icon: "navigate-outline" as const,
            valor: `${(distancia / 1000).toFixed(2)} km`,
            titulo: "Distancia",
          },
          {
            icon: "location-outline" as const,
            valor: `${Math.round(distancia)} m`,
            titulo: "Metros recorridos",
          },
          {
            icon: "speedometer-outline" as const,
            valor: `${velocidad.toFixed(1)} km/h`,
            titulo: "Velocidad promedio",
          },
        ].map((dato) => (
          <View key={dato.titulo} style={styles.statCard}>
            <Ionicons name={dato.icon} size={29} color="#A855F7" />

            <Text style={styles.statValue}>{dato.valor}</Text>

            <Text style={styles.statLabel}>{dato.titulo}</Text>
          </View>
        ))}
      </View>

      <View style={styles.gpsCard}>
        <Ionicons name="location" size={24} color="#A855F7" />

        <Text style={styles.gpsTitle}>Estado del GPS</Text>

        <Text
          style={[
            styles.gpsStatus,
            gps === "Activo" && {
              color: "#4ADE80",
            },
          ]}
        >
          {gps}
        </Text>
      </View>

      {estado === "detenido" ? (
        <TouchableOpacity
          style={[styles.primaryButton, iniciando && styles.disabled]}
          onPress={() => void iniciarSesionCardio()}
          disabled={iniciando}
        >
          {iniciando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Ionicons name="play" size={23} color="#FFFFFF" />
          )}

          <Text style={styles.buttonText}>
            {iniciando ? "Iniciando..." : "Iniciar entrenamiento"}
          </Text>
        </TouchableOpacity>
      ) : (
        <View style={styles.controls}>
          <TouchableOpacity
            style={[styles.secondaryButton, guardando && styles.disabled]}
            onPress={estado === "activo" ? pausarSesion : continuarSesion}
            disabled={guardando}
          >
            <Ionicons
              name={estado === "activo" ? "pause" : "play"}
              size={23}
              color="#A855F7"
            />

            <Text style={styles.secondaryText}>
              {estado === "activo" ? "Pausar" : "Continuar"}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.finishButton, guardando && styles.disabled]}
            onPress={() => void finalizarSesion()}
            disabled={guardando}
          >
            {guardando ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Ionicons name="stop" size={22} color="#FFFFFF" />
            )}

            <Text style={styles.buttonText}>
              {guardando ? "Guardando..." : "Finalizar"}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {error !== "" && (
        <View style={styles.errorCard}>
          <Ionicons name="alert-circle-outline" size={24} color="#F87171" />

          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <View style={styles.summaryCard}>
        <Text style={styles.sectionTitle}>Resumen de cardio</Text>

        {[
          ["Sesiones realizadas", String(sesiones.length)],
          ["Pasos acumulados", String(pasosTotales)],
          ["Distancia total", `${(distanciaTotal / 1000).toFixed(2)} km`],
          ["Tiempo acumulado", formatearTiempo(tiempoTotal)],
        ].map(([titulo, valor]) => (
          <View key={titulo} style={styles.summaryRow}>
            <Text style={styles.summaryLabel}>{titulo}</Text>

            <Text style={styles.summaryValue}>{valor}</Text>
          </View>
        ))}
      </View>

      <View style={styles.sectionHeader}>
        <Text style={styles.sectionTitle}>Historial de cardio</Text>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={() => void cargarHistorial()}
          disabled={cargando || guardando || eliminando !== null}
        >
          <Ionicons name="refresh-outline" size={24} color="#A855F7" />
        </TouchableOpacity>
      </View>

      {cargando ? (
        <View style={styles.emptyCard}>
          <ActivityIndicator size="large" color="#A855F7" />

          <Text style={styles.emptyText}>Cargando sesiones...</Text>
        </View>
      ) : sesiones.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="walk-outline" size={48} color="#A855F7" />

          <Text style={styles.emptyTitle}>No hay sesiones registradas</Text>

          <Text style={styles.emptyText}>
            Tus entrenamientos guardados aparecerán aquí.
          </Text>
        </View>
      ) : (
        sesiones.map((sesion) => (
          <View key={sesion.id} style={styles.historyCard}>
            <View style={styles.historyHeader}>
              <View style={styles.historyIcon}>
                <Ionicons name="walk" size={27} color="#A855F7" />
              </View>

              <View style={styles.historyInfo}>
                <Text style={styles.historyTitle}>Sesión de cardio</Text>

                <Text style={styles.historyDate}>
                  {new Date(sesion.fecha).toLocaleDateString("es-MX", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </Text>
              </View>
            </View>

            <View style={styles.historyStats}>
              {[
                [String(sesion.pasos), "Pasos"],
                [
                  `${(sesion.distancia_metros / 1000).toFixed(2)} km`,
                  "Distancia",
                ],
                [formatearTiempo(sesion.duracion_segundos), "Duración"],
              ].map(([valor, titulo]) => (
                <View key={titulo} style={styles.historyStat}>
                  <Text style={styles.historyValue}>{valor}</Text>

                  <Text style={styles.statLabel}>{titulo}</Text>
                </View>
              ))}
            </View>

            <TouchableOpacity
              style={styles.deleteButton}
              onPress={() => confirmarEliminar(sesion.id)}
              disabled={eliminando !== null || guardando}
            >
              {eliminando === sesion.id ? (
                <ActivityIndicator color="#F87171" />
              ) : (
                <Ionicons name="trash-outline" size={20} color="#F87171" />
              )}

              <Text style={styles.deleteText}>Eliminar sesión</Text>
            </TouchableOpacity>
          </View>
        ))
      )}

      <View style={styles.syncInfo}>
        <Ionicons name="cloud-outline" size={20} color="#A855F7" />

        <Text style={styles.syncText}>Sesiones almacenadas en tu cuenta</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0B12",
  },
  content: {
    padding: 20,
    paddingTop: 55,
    paddingBottom: 45,
    width: "100%",
    maxWidth: 800,
    alignSelf: "center",
  },
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 25,
  },
  backText: {
    color: "#FFFFFF",
    fontSize: 16,
  },
  header: {
    alignItems: "center",
    marginBottom: 30,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "bold",
    marginTop: 15,
    textAlign: "center",
  },
  subtitle: {
    color: "#A1A1AA",
    fontSize: 14,
    marginTop: 8,
  },
  timerCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 20,
    padding: 25,
    alignItems: "center",
    marginBottom: 20,
    borderWidth: 1,
    borderColor: "#7C3AED",
  },
  timer: {
    color: "#FFFFFF",
    fontSize: 43,
    fontWeight: "bold",
    fontVariant: ["tabular-nums"],
    marginTop: 15,
  },
  timerLabel: {
    color: "#A1A1AA",
    fontSize: 13,
    marginTop: 8,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 18,
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  statusText: {
    color: "#A1A1AA",
    fontSize: 12,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  statCard: {
    width: "48%",
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 18,
    alignItems: "center",
    marginBottom: 15,
  },
  statValue: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "bold",
    marginTop: 12,
  },
  statLabel: {
    color: "#A1A1AA",
    fontSize: 11,
    marginTop: 6,
    textAlign: "center",
  },
  gpsCard: {
    backgroundColor: "#1C1C29",
    padding: 16,
    borderRadius: 14,
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 20,
  },
  gpsTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
    flex: 1,
  },
  gpsStatus: {
    color: "#A1A1AA",
    fontSize: 12,
    flexShrink: 1,
    textAlign: "right",
  },
  primaryButton: {
    backgroundColor: "#7C3AED",
    borderRadius: 14,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginBottom: 20,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  controls: {
    flexDirection: "row",
    gap: 12,
    marginBottom: 20,
  },
  secondaryButton: {
    flex: 1,
    borderWidth: 1,
    borderColor: "#A855F7",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  secondaryText: {
    color: "#A855F7",
    fontSize: 15,
    fontWeight: "bold",
  },
  finishButton: {
    flex: 1,
    backgroundColor: "#7C3AED",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
  },
  disabled: {
    opacity: 0.6,
  },
  errorCard: {
    backgroundColor: "#3B1D26",
    padding: 15,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 20,
  },
  errorText: {
    color: "#F87171",
    fontSize: 13,
    flex: 1,
  },
  summaryCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 20,
    marginBottom: 25,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
    flexShrink: 1,
  },
  summaryRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: "#30303D",
    paddingVertical: 15,
  },
  summaryLabel: {
    color: "#A1A1AA",
    fontSize: 13,
    flex: 1,
  },
  summaryValue: {
    color: "#A855F7",
    fontSize: 16,
    fontWeight: "bold",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  refreshButton: {
    backgroundColor: "#1C1C29",
    padding: 12,
    borderRadius: 12,
  },
  emptyCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 30,
    alignItems: "center",
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
    marginTop: 15,
    textAlign: "center",
  },
  emptyText: {
    color: "#A1A1AA",
    fontSize: 13,
    marginTop: 10,
    textAlign: "center",
  },
  historyCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 18,
    marginBottom: 16,
  },
  historyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  historyIcon: {
    width: 50,
    height: 50,
    borderRadius: 14,
    backgroundColor: "#302044",
    alignItems: "center",
    justifyContent: "center",
  },
  historyInfo: {
    flex: 1,
  },
  historyTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
  },
  historyDate: {
    color: "#A1A1AA",
    fontSize: 12,
    marginTop: 6,
  },
  historyStats: {
    flexDirection: "row",
    gap: 8,
    marginTop: 18,
    marginBottom: 18,
  },
  historyStat: {
    flex: 1,
    backgroundColor: "#101018",
    paddingVertical: 15,
    paddingHorizontal: 4,
    borderRadius: 12,
    alignItems: "center",
  },
  historyValue: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  deleteButton: {
    borderWidth: 1,
    borderColor: "#F87171",
    borderRadius: 12,
    padding: 13,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  deleteText: {
    color: "#F87171",
    fontSize: 14,
    fontWeight: "bold",
  },
  syncInfo: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
    marginTop: 25,
  },
  syncText: {
    color: "#A1A1AA",
    fontSize: 12,
  },
});
