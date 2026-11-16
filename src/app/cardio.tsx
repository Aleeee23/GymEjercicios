import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { Accelerometer } from "expo-sensors";
import { useEffect, useRef, useState } from "react";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

type Estado = "detenido" | "activo" | "pausado";

type SesionCardio = {
  id: string;
  fecha: string;
  pasos: number;
  duracionSegundos: number;
};

const STORAGE_KEY = "@gym_cardio_sesiones";

export default function CardioScreen() {
  const [estado, setEstado] = useState<Estado>("detenido");
  const [pasos, setPasos] = useState(0);
  const [segundos, setSegundos] = useState(0);
  const [sensorDisponible, setSensorDisponible] = useState(false);
  const [verificando, setVerificando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const estadoRef = useRef<Estado>("detenido");
  const pasosRef = useRef(0);
  const segundosRef = useRef(0);
  const ultimoPaso = useRef(0);
  const magnitudAnterior = useRef(1);
  const movimientoAnterior = useRef(0);
  const filtro = useRef(0);

  const cambiarEstado = (nuevo: Estado) => {
    estadoRef.current = nuevo;
    setEstado(nuevo);
  };

  useEffect(() => {
    let montado = true;

    const verificar = async () => {
      try {
        const disponible =
          Platform.OS !== "web" && (await Accelerometer.isAvailableAsync());

        if (montado) {
          setSensorDisponible(disponible);
        }
      } catch {
        if (montado) {
          setSensorDisponible(false);
        }
      } finally {
        if (montado) {
          setVerificando(false);
        }
      }
    };

    verificar();

    return () => {
      montado = false;
    };
  }, []);

  useEffect(() => {
    if (estado !== "activo" || !sensorDisponible) {
      return;
    }

    const intervalo = setInterval(() => {
      segundosRef.current += 1;
      setSegundos(segundosRef.current);
    }, 1000);

    return () => clearInterval(intervalo);
  }, [estado, sensorDisponible]);

  useEffect(() => {
    if (estado !== "activo" || !sensorDisponible) {
      return;
    }

    Accelerometer.setUpdateInterval(80);

    const suscripcion = Accelerometer.addListener(({ x, y, z }) => {
      if (estadoRef.current !== "activo") {
        return;
      }

      const magnitud = Math.sqrt(x * x + y * y + z * z);

      filtro.current = filtro.current * 0.8 + magnitud * 0.2;

      const movimiento = magnitud - filtro.current;

      const ahora = Date.now();

      const esPico =
        movimientoAnterior.current > 0.12 &&
        movimiento < movimientoAnterior.current &&
        movimientoAnterior.current > 0.18;

      const tiempoDesdeUltimoPaso = ahora - ultimoPaso.current;

      if (
        esPico &&
        tiempoDesdeUltimoPaso >= 300 &&
        tiempoDesdeUltimoPaso <= 2500
      ) {
        pasosRef.current += 1;
        setPasos(pasosRef.current);
        ultimoPaso.current = ahora;
      } else if (
        esPico &&
        (ultimoPaso.current === 0 || tiempoDesdeUltimoPaso > 2500)
      ) {
        ultimoPaso.current = ahora;
      }

      magnitudAnterior.current = magnitud;
      movimientoAnterior.current = movimiento;
    });

    return () => {
      suscripcion.remove();
    };
  }, [estado, sensorDisponible]);

  const iniciar = () => {
    if (!sensorDisponible) {
      return;
    }

    pasosRef.current = 0;
    segundosRef.current = 0;
    ultimoPaso.current = 0;
    magnitudAnterior.current = 1;
    movimientoAnterior.current = 0;
    filtro.current = 1;

    setPasos(0);
    setSegundos(0);
    cambiarEstado("activo");
  };

  const pausar = () => {
    cambiarEstado("pausado");
  };

  const continuar = () => {
    ultimoPaso.current = 0;
    movimientoAnterior.current = 0;
    cambiarEstado("activo");
  };

  const finalizar = async () => {
    if (guardando) {
      return;
    }

    cambiarEstado("pausado");

    try {
      setGuardando(true);

      const datos = await AsyncStorage.getItem(STORAGE_KEY);

      const sesiones: SesionCardio[] = datos ? JSON.parse(datos) : [];

      if (!Array.isArray(sesiones)) {
        throw new Error("Historial inválido");
      }

      const nuevaSesion: SesionCardio = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        fecha: new Date().toISOString(),
        pasos: pasosRef.current,
        duracionSegundos: segundosRef.current,
      };

      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([...sesiones, nuevaSesion]),
      );

      cambiarEstado("detenido");

      if (Platform.OS === "web") {
        window.alert("Sesión guardada correctamente");
      } else {
        Alert.alert(
          "Sesión guardada",
          "Tu actividad de cardio se guardó correctamente.",
        );
      }
    } catch {
      if (Platform.OS === "web") {
        window.alert("No se pudo guardar la sesión");
      } else {
        Alert.alert("Error", "No se pudo guardar la sesión.");
      }
    } finally {
      setGuardando(false);
    }
  };

  const formatoTiempo = (total: number) => {
    const horas = Math.floor(total / 3600);
    const minutos = Math.floor((total % 3600) / 60);
    const seg = total % 60;

    return [horas, minutos, seg]
      .map((n) => String(n).padStart(2, "0"))
      .join(":");
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity
          style={styles.back}
          onPress={() => router.replace("/")}
        >
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />
          <Text style={styles.backText}>Inicio</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Ionicons name="walk" size={48} color="#A855F7" />

          <Text style={styles.title}>Cardio y pasos</Text>

          <Text style={styles.subtitle}>
            Registra tu actividad física con el acelerómetro
          </Text>
        </View>

        <View style={styles.counterCard}>
          <View style={styles.circle}>
            <Ionicons name="footsteps" size={42} color="#A855F7" />

            <Text style={styles.steps}>{pasos.toLocaleString("es-MX")}</Text>

            <Text style={styles.stepsLabel}>Pasos estimados</Text>
          </View>

          <Text style={styles.counterNote}>
            Conteo experimental basado en movimiento
          </Text>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.statCard}>
            <Ionicons name="time-outline" size={27} color="#A855F7" />

            <Text style={styles.statValue}>{formatoTiempo(segundos)}</Text>

            <Text style={styles.statLabel}>Duración</Text>
          </View>

          <View style={styles.statCard}>
            <Ionicons name="pulse" size={27} color="#A855F7" />

            <Text style={styles.statValue}>
              {estado === "activo"
                ? "Activo"
                : estado === "pausado"
                  ? "Pausado"
                  : "Detenido"}
            </Text>

            <Text style={styles.statLabel}>Estado</Text>
          </View>
        </View>

        <View style={styles.sensorCard}>
          <Ionicons
            name={sensorDisponible ? "checkmark-circle" : "information-circle"}
            size={26}
            color={sensorDisponible ? "#4ADE80" : "#FBBF24"}
          />

          <View style={styles.sensorText}>
            <Text style={styles.sensorTitle}>
              {verificando
                ? "Verificando acelerómetro"
                : sensorDisponible
                  ? "Acelerómetro disponible"
                  : "Acelerómetro no disponible"}
            </Text>

            <Text style={styles.sensorDescription}>
              {sensorDisponible
                ? "Puedes iniciar una sesión de cardio."
                : "Abre la aplicación en un teléfono compatible para utilizar esta función."}
            </Text>
          </View>
        </View>

        {estado === "detenido" && (
          <TouchableOpacity
            style={[styles.primaryButton, !sensorDisponible && styles.disabled]}
            disabled={!sensorDisponible || verificando}
            onPress={iniciar}
          >
            <Ionicons name="play" size={22} color="#FFFFFF" />
            <Text style={styles.buttonText}>Iniciar cardio</Text>
          </TouchableOpacity>
        )}

        {estado === "activo" && (
          <View style={styles.buttonsRow}>
            <TouchableOpacity style={styles.pauseButton} onPress={pausar}>
              <Ionicons name="pause" size={21} color="#FFFFFF" />
              <Text style={styles.buttonText}>Pausar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.finishButton}
              disabled={guardando}
              onPress={finalizar}
            >
              <Ionicons name="stop" size={21} color="#FFFFFF" />
              <Text style={styles.buttonText}>Finalizar</Text>
            </TouchableOpacity>
          </View>
        )}

        {estado === "pausado" && (
          <View style={styles.buttonsRow}>
            <TouchableOpacity
              style={styles.primaryButtonSmall}
              disabled={guardando}
              onPress={continuar}
            >
              <Ionicons name="play" size={21} color="#FFFFFF" />
              <Text style={styles.buttonText}>Continuar</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.finishButton}
              disabled={guardando}
              onPress={finalizar}
            >
              <Ionicons name="stop" size={21} color="#FFFFFF" />
              <Text style={styles.buttonText}>Finalizar</Text>
            </TouchableOpacity>
          </View>
        )}

        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>
            <Ionicons
              name="information-circle-outline"
              size={19}
              color="#A855F7"
            />{" "}
            ¿Cómo funciona?
          </Text>

          <Text style={styles.infoText}>
            La aplicación analiza los cambios de aceleración del teléfono para
            estimar los pasos durante una sesión de cardio.
          </Text>

          <Text style={styles.infoText}>
            Mantén el teléfono contigo mientras caminas. Los resultados son
            aproximados y pueden variar según el dispositivo y la posición del
            teléfono.
          </Text>

          <Text style={styles.infoText}>
            La medición funciona mientras la pantalla de cardio permanece activa
            y la aplicación está en primer plano.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0B12",
  },
  content: {
    padding: 20,
    paddingTop: 50,
    paddingBottom: 50,
    width: "100%",
    maxWidth: 650,
    alignSelf: "center",
  },
  back: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 30,
  },
  backText: {
    color: "#FFFFFF",
    fontSize: 16,
    marginLeft: 10,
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
  },
  subtitle: {
    color: "#A1A1AA",
    fontSize: 14,
    textAlign: "center",
    marginTop: 10,
    lineHeight: 22,
  },
  counterCard: {
    backgroundColor: "#1C1C29",
    padding: 25,
    borderRadius: 20,
    alignItems: "center",
    marginBottom: 20,
  },
  circle: {
    width: 235,
    height: 235,
    borderRadius: 118,
    borderWidth: 10,
    borderColor: "#7C3AED",
    alignItems: "center",
    justifyContent: "center",
  },
  steps: {
    color: "#FFFFFF",
    fontSize: 43,
    fontWeight: "bold",
    marginTop: 12,
  },
  stepsLabel: {
    color: "#A1A1AA",
    fontSize: 14,
    marginTop: 5,
  },
  counterNote: {
    color: "#71717A",
    fontSize: 12,
    textAlign: "center",
    marginTop: 20,
  },
  statsRow: {
    flexDirection: "row",
    gap: 15,
    marginBottom: 20,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#1C1C29",
    borderRadius: 16,
    padding: 20,
    alignItems: "center",
  },
  statValue: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "bold",
    marginTop: 12,
  },
  statLabel: {
    color: "#A1A1AA",
    fontSize: 12,
    marginTop: 6,
  },
  sensorCard: {
    backgroundColor: "#1C1C29",
    padding: 18,
    borderRadius: 15,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 25,
    gap: 15,
  },
  sensorText: {
    flex: 1,
  },
  sensorTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  sensorDescription: {
    color: "#A1A1AA",
    fontSize: 12,
    marginTop: 5,
    lineHeight: 19,
  },
  primaryButton: {
    backgroundColor: "#7C3AED",
    padding: 18,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  primaryButtonSmall: {
    flex: 1,
    backgroundColor: "#7C3AED",
    padding: 17,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  disabled: {
    opacity: 0.4,
  },
  buttonsRow: {
    flexDirection: "row",
    gap: 12,
  },
  pauseButton: {
    flex: 1,
    backgroundColor: "#353548",
    padding: 17,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  finishButton: {
    flex: 1,
    backgroundColor: "#B91C1C",
    padding: 17,
    borderRadius: 12,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  infoCard: {
    backgroundColor: "#1C1C29",
    padding: 22,
    borderRadius: 16,
    marginTop: 30,
  },
  infoTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
    marginBottom: 15,
  },
  infoText: {
    color: "#A1A1AA",
    fontSize: 13,
    lineHeight: 21,
    marginBottom: 12,
  },
});
