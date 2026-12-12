import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import {
    Ejercicio,
    SesionCardio,
    obtenerEjercicios,
    obtenerSesionesCardio,
} from "../services/api";

type Icono = keyof typeof Ionicons.glyphMap;

type RecordPersonal = {
  nombre: string;
  grupo: string;
  pesoMaximo: number;
  fechaPeso: string;
  repeticionesMaximas: number;
  fechaRepeticiones: string;
  volumenMaximo: number;
  fechaVolumen: string;
  registros: number;
};

function numero(valor: string | number) {
  const resultado = Number(String(valor).replace(",", "."));

  return Number.isFinite(resultado) ? Math.max(0, resultado) : 0;
}

function formatearNumero(valor: number) {
  return valor.toLocaleString("es-MX", {
    maximumFractionDigits: 2,
  });
}

function formatearFecha(fecha: string) {
  if (!fecha) return "Sin registros";

  const valor = new Date(fecha);

  if (Number.isNaN(valor.getTime())) {
    return "Sin fecha";
  }

  return valor.toLocaleDateString("es-MX", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

function formatearDuracion(segundos: number) {
  const horas = Math.floor(segundos / 3600);

  const minutos = Math.floor((segundos % 3600) / 60);

  const restantes = Math.floor(segundos % 60);

  if (horas > 0) {
    return `${horas} h ${minutos} min`;
  }

  return `${minutos} min ${restantes} s`;
}

function calcularVolumen(ejercicio: Ejercicio) {
  return (
    numero(ejercicio.peso) *
    numero(ejercicio.series) *
    numero(ejercicio.repeticiones)
  );
}

function calcularVelocidad(sesion: SesionCardio) {
  if (sesion.duracion_segundos <= 0) return 0;

  return sesion.distancia_metros / 1000 / (sesion.duracion_segundos / 3600);
}

function obtenerMaximo<T>(
  registros: T[],
  calcular: (registro: T) => number,
): T | null {
  return registros.reduce<T | null>((mejor, actual) => {
    if (mejor === null || calcular(actual) > calcular(mejor)) {
      return actual;
    }

    return mejor;
  }, null);
}

function calcularRecords(ejercicios: Ejercicio[]): RecordPersonal[] {
  const grupos = new Map<string, Ejercicio[]>();

  ejercicios.forEach((ejercicio) => {
    const clave = `${ejercicio.grupo.trim().toLowerCase()}|${ejercicio.nombre
      .trim()
      .toLowerCase()}`;

    const anteriores = grupos.get(clave) || [];

    grupos.set(clave, [...anteriores, ejercicio]);
  });

  return Array.from(grupos.values())
    .map((registros) => {
      const mejorPeso = obtenerMaximo(registros, (ejercicio) =>
        numero(ejercicio.peso),
      )!;

      const mejoresRepeticiones = obtenerMaximo(registros, (ejercicio) =>
        numero(ejercicio.repeticiones),
      )!;

      const mejorVolumen = obtenerMaximo(registros, calcularVolumen)!;

      return {
        nombre: registros[0].nombre,
        grupo: registros[0].grupo,
        pesoMaximo: numero(mejorPeso.peso),
        fechaPeso: mejorPeso.fecha,
        repeticionesMaximas: numero(mejoresRepeticiones.repeticiones),
        fechaRepeticiones: mejoresRepeticiones.fecha,
        volumenMaximo: calcularVolumen(mejorVolumen),
        fechaVolumen: mejorVolumen.fecha,
        registros: registros.length,
      };
    })
    .sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));
}

function TarjetaRecord({
  icono,
  titulo,
  valor,
  descripcion,
  color = "#A855F7",
}: {
  icono: Icono;
  titulo: string;
  valor: string;
  descripcion: string;
  color?: string;
}) {
  return (
    <View style={styles.recordCard}>
      <View style={styles.recordIcon}>
        <Ionicons name={icono} size={28} color={color} />
      </View>

      <Text style={[styles.recordValue, { color }]}>{valor}</Text>

      <Text style={styles.recordTitle}>{titulo}</Text>

      <Text style={styles.recordDescription}>{descripcion}</Text>
    </View>
  );
}

export default function RecordsScreen() {
  const { token } = useAuth();

  const [ejercicios, setEjercicios] = useState<Ejercicio[]>([]);

  const [sesiones, setSesiones] = useState<SesionCardio[]>([]);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");
  const [grupoSeleccionado, setGrupoSeleccionado] = useState("Todos");

  const cargarDatos = useCallback(
    async (vigente: () => boolean = () => true) => {
      if (!token) {
        if (vigente()) {
          setError("No hay una sesión activa.");
          setCargando(false);
        }

        return;
      }

      if (vigente()) {
        setCargando(true);
        setError("");
      }

      try {
        const [respuestaEjercicios, respuestaCardio] = await Promise.all([
          obtenerEjercicios(token),
          obtenerSesionesCardio(token),
        ]);

        if (!vigente()) return;

        setEjercicios(respuestaEjercicios.ejercicios);

        setSesiones(respuestaCardio.sesiones);
      } catch (error) {
        if (!vigente()) return;

        setError(
          error instanceof Error
            ? error.message
            : "No se pudieron cargar los récords.",
        );
      } finally {
        if (vigente()) {
          setCargando(false);
        }
      }
    },
    [token],
  );

  useFocusEffect(
    useCallback(() => {
      let activo = true;

      void cargarDatos(() => activo);

      return () => {
        activo = false;
      };
    }, [cargarDatos]),
  );

  const records = useMemo(() => calcularRecords(ejercicios), [ejercicios]);

  const grupos = useMemo(
    () => [
      "Todos",
      ...Array.from(new Set(records.map((record) => record.grupo))).sort(
        (a, b) => a.localeCompare(b, "es"),
      ),
    ],
    [records],
  );

  const recordsFiltrados = useMemo(
    () =>
      grupoSeleccionado === "Todos"
        ? records
        : records.filter((record) => record.grupo === grupoSeleccionado),
    [records, grupoSeleccionado],
  );

  const mejorPeso = useMemo(
    () => obtenerMaximo(ejercicios, (ejercicio) => numero(ejercicio.peso)),
    [ejercicios],
  );

  const mejoresRepeticiones = useMemo(
    () =>
      obtenerMaximo(ejercicios, (ejercicio) => numero(ejercicio.repeticiones)),
    [ejercicios],
  );

  const mejorVolumen = useMemo(
    () => obtenerMaximo(ejercicios, calcularVolumen),
    [ejercicios],
  );

  const mejorDistancia = useMemo(
    () => obtenerMaximo(sesiones, (sesion) => sesion.distancia_metros),
    [sesiones],
  );

  const mejoresPasos = useMemo(
    () => obtenerMaximo(sesiones, (sesion) => sesion.pasos),
    [sesiones],
  );

  const mejorDuracion = useMemo(
    () => obtenerMaximo(sesiones, (sesion) => sesion.duracion_segundos),
    [sesiones],
  );

  const mejorVelocidad = useMemo(
    () => obtenerMaximo(sesiones, calcularVelocidad),
    [sesiones],
  );

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.topRow}>
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />

          <Text style={styles.backText}>Volver</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={() => void cargarDatos()}
          disabled={cargando}
        >
          <Ionicons name="refresh-outline" size={24} color="#A855F7" />
        </TouchableOpacity>
      </View>

      <View style={styles.header}>
        <View style={styles.trophyContainer}>
          <Ionicons name="trophy" size={50} color="#FBBF24" />
        </View>

        <Text style={styles.title}>Récords personales</Text>

        <Text style={styles.subtitle}>Supera tus propios límites</Text>
      </View>

      {cargando ? (
        <View style={styles.loadingCard}>
          <ActivityIndicator size="large" color="#A855F7" />

          <Text style={styles.loadingText}>Cargando tus récords...</Text>
        </View>
      ) : error !== "" ? (
        <View style={styles.errorCard}>
          <Ionicons name="alert-circle-outline" size={35} color="#F87171" />

          <Text style={styles.errorText}>{error}</Text>

          <TouchableOpacity
            style={styles.retryButton}
            onPress={() => void cargarDatos()}
          >
            <Text style={styles.retryText}>Reintentar</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={styles.summaryGrid}>
            <View style={styles.summaryCard}>
              <Ionicons name="barbell" size={30} color="#A855F7" />

              <Text style={styles.summaryValue}>{records.length}</Text>

              <Text style={styles.summaryLabel}>Ejercicios diferentes</Text>
            </View>

            <View style={styles.summaryCard}>
              <Ionicons name="trophy" size={30} color="#FBBF24" />

              <Text style={styles.summaryValue}>{records.length * 3}</Text>

              <Text style={styles.summaryLabel}>Récords de fuerza</Text>
            </View>

            <View style={styles.summaryCard}>
              <Ionicons name="fitness" size={30} color="#A855F7" />

              <Text style={styles.summaryValue}>{ejercicios.length}</Text>

              <Text style={styles.summaryLabel}>Registros de ejercicio</Text>
            </View>

            <View style={styles.summaryCard}>
              <Ionicons name="walk" size={30} color="#A855F7" />

              <Text style={styles.summaryValue}>{sesiones.length}</Text>

              <Text style={styles.summaryLabel}>Sesiones de cardio</Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Récords de fuerza</Text>

          <View style={styles.strengthCard}>
            <View style={styles.strengthRow}>
              <View style={styles.recordIcon}>
                <Ionicons name="medal" size={28} color="#FBBF24" />
              </View>

              <View style={styles.strengthInfo}>
                <Text style={styles.strengthTitle}>Peso máximo levantado</Text>

                <Text style={styles.strengthName}>
                  {mejorPeso?.nombre || "Sin registros"}
                </Text>

                {mejorPeso && (
                  <Text style={styles.date}>
                    {formatearFecha(mejorPeso.fecha)}
                  </Text>
                )}
              </View>

              <Text style={styles.strengthValue}>
                {mejorPeso
                  ? `${formatearNumero(numero(mejorPeso.peso))} kg`
                  : "—"}
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.strengthRow}>
              <View style={styles.recordIcon}>
                <Ionicons name="repeat" size={28} color="#A855F7" />
              </View>

              <View style={styles.strengthInfo}>
                <Text style={styles.strengthTitle}>
                  Mayor número de repeticiones
                </Text>

                <Text style={styles.strengthName}>
                  {mejoresRepeticiones?.nombre || "Sin registros"}
                </Text>

                {mejoresRepeticiones && (
                  <Text style={styles.date}>
                    {formatearFecha(mejoresRepeticiones.fecha)}
                  </Text>
                )}
              </View>

              <Text style={styles.strengthValue}>
                {mejoresRepeticiones
                  ? formatearNumero(numero(mejoresRepeticiones.repeticiones))
                  : "—"}
              </Text>
            </View>

            <View style={styles.divider} />

            <View style={styles.strengthRow}>
              <View style={styles.recordIcon}>
                <Ionicons name="stats-chart" size={28} color="#A855F7" />
              </View>

              <View style={styles.strengthInfo}>
                <Text style={styles.strengthTitle}>Mayor volumen</Text>

                <Text style={styles.strengthName}>
                  {mejorVolumen?.nombre || "Sin registros"}
                </Text>

                {mejorVolumen && (
                  <Text style={styles.date}>
                    {formatearFecha(mejorVolumen.fecha)}
                  </Text>
                )}
              </View>

              <Text style={styles.strengthValue}>
                {mejorVolumen
                  ? `${formatearNumero(calcularVolumen(mejorVolumen))} kg`
                  : "—"}
              </Text>
            </View>
          </View>

          <Text style={styles.sectionTitle}>Récords de cardio</Text>

          <View style={styles.recordsGrid}>
            <TarjetaRecord
              icono="location-outline"
              titulo="Mayor distancia"
              valor={
                mejorDistancia
                  ? `${formatearNumero(
                      mejorDistancia.distancia_metros / 1000,
                    )} km`
                  : "—"
              }
              descripcion={formatearFecha(mejorDistancia?.fecha || "")}
            />

            <TarjetaRecord
              icono="footsteps-outline"
              titulo="Mayor cantidad de pasos"
              valor={mejoresPasos ? formatearNumero(mejoresPasos.pasos) : "—"}
              descripcion={formatearFecha(mejoresPasos?.fecha || "")}
            />

            <TarjetaRecord
              icono="timer-outline"
              titulo="Mayor duración"
              valor={
                mejorDuracion
                  ? formatearDuracion(mejorDuracion.duracion_segundos)
                  : "—"
              }
              descripcion={formatearFecha(mejorDuracion?.fecha || "")}
            />

            <TarjetaRecord
              icono="speedometer-outline"
              titulo="Velocidad promedio máxima"
              valor={
                mejorVelocidad
                  ? `${formatearNumero(calcularVelocidad(mejorVelocidad))} km/h`
                  : "—"
              }
              descripcion={formatearFecha(mejorVelocidad?.fecha || "")}
            />
          </View>

          <Text style={styles.sectionTitle}>Récords por ejercicio</Text>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.filtersContent}
          >
            {grupos.map((grupo) => (
              <TouchableOpacity
                key={grupo}
                style={[
                  styles.filterButton,
                  grupoSeleccionado === grupo && styles.filterSelected,
                ]}
                onPress={() => setGrupoSeleccionado(grupo)}
              >
                <Text
                  style={[
                    styles.filterText,
                    grupoSeleccionado === grupo && styles.filterTextSelected,
                  ]}
                >
                  {grupo}
                </Text>
              </TouchableOpacity>
            ))}
          </ScrollView>

          {recordsFiltrados.length === 0 ? (
            <View style={styles.emptyCard}>
              <Ionicons name="barbell-outline" size={50} color="#A855F7" />

              <Text style={styles.emptyTitle}>Sin récords registrados</Text>

              <Text style={styles.emptyText}>
                Registra tus entrenamientos para consultar tus récords
                personales.
              </Text>

              <TouchableOpacity
                style={styles.retryButton}
                onPress={() => router.push("/registrar")}
              >
                <Text style={styles.retryText}>Registrar ejercicio</Text>
              </TouchableOpacity>
            </View>
          ) : (
            recordsFiltrados.map((record) => (
              <View
                key={`${record.grupo}|${record.nombre}`}
                style={styles.exerciseCard}
              >
                <View style={styles.exerciseHeader}>
                  <View style={styles.exerciseIcon}>
                    <Ionicons name="trophy-outline" size={28} color="#FBBF24" />
                  </View>

                  <View style={styles.exerciseInfo}>
                    <Text style={styles.exerciseName}>{record.nombre}</Text>

                    <Text style={styles.exerciseGroup}>{record.grupo}</Text>
                  </View>

                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>
                      {record.registros} registros
                    </Text>
                  </View>
                </View>

                <View style={styles.exerciseStats}>
                  <View style={styles.exerciseStat}>
                    <Text style={styles.exerciseLabel}>Peso máximo</Text>

                    <Text style={styles.exerciseValue}>
                      {formatearNumero(record.pesoMaximo)} kg
                    </Text>

                    <Text style={styles.exerciseDate}>
                      {formatearFecha(record.fechaPeso)}
                    </Text>
                  </View>

                  <View style={styles.exerciseStat}>
                    <Text style={styles.exerciseLabel}>Repeticiones</Text>

                    <Text style={styles.exerciseValue}>
                      {record.repeticionesMaximas}
                    </Text>

                    <Text style={styles.exerciseDate}>
                      {formatearFecha(record.fechaRepeticiones)}
                    </Text>
                  </View>

                  <View style={styles.exerciseStat}>
                    <Text style={styles.exerciseLabel}>Volumen máximo</Text>

                    <Text style={styles.exerciseValue}>
                      {formatearNumero(record.volumenMaximo)} kg
                    </Text>

                    <Text style={styles.exerciseDate}>
                      {formatearFecha(record.fechaVolumen)}
                    </Text>
                  </View>
                </View>
              </View>
            ))
          )}

          <View style={styles.infoCard}>
            <Ionicons
              name="information-circle-outline"
              size={28}
              color="#A855F7"
            />

            <View style={styles.infoContent}>
              <Text style={styles.infoTitle}>Actualización automática</Text>

              <Text style={styles.infoText}>
                Tus récords se calculan a partir de los entrenamientos guardados
                en tu cuenta. El volumen se obtiene multiplicando el peso por
                las series y las repeticiones.
              </Text>
            </View>
          </View>
        </>
      )}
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
    maxWidth: 900,
    alignSelf: "center",
  },
  topRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 25,
  },
  back: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  backText: {
    color: "#FFFFFF",
    fontSize: 16,
  },
  refreshButton: {
    backgroundColor: "#1C1C29",
    borderRadius: 12,
    padding: 11,
  },
  header: {
    alignItems: "center",
    marginBottom: 30,
  },
  trophyContainer: {
    width: 90,
    height: 90,
    backgroundColor: "#352B19",
    borderRadius: 25,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "bold",
    textAlign: "center",
  },
  subtitle: {
    color: "#A1A1AA",
    fontSize: 14,
    marginTop: 8,
  },
  summaryGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  summaryCard: {
    width: "48%",
    backgroundColor: "#1C1C29",
    borderRadius: 17,
    padding: 18,
    alignItems: "center",
    marginBottom: 15,
  },
  summaryValue: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "bold",
    marginTop: 10,
  },
  summaryLabel: {
    color: "#A1A1AA",
    fontSize: 12,
    textAlign: "center",
    marginTop: 6,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "bold",
    marginBottom: 18,
    marginTop: 8,
  },
  strengthCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 17,
    marginBottom: 25,
  },
  strengthRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 10,
  },
  recordIcon: {
    width: 50,
    height: 50,
    borderRadius: 13,
    backgroundColor: "#302044",
    alignItems: "center",
    justifyContent: "center",
  },
  strengthInfo: {
    flex: 1,
  },
  strengthTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "bold",
  },
  strengthName: {
    color: "#A1A1AA",
    fontSize: 12,
    marginTop: 5,
  },
  strengthValue: {
    color: "#A855F7",
    fontSize: 17,
    fontWeight: "bold",
    maxWidth: "35%",
    textAlign: "right",
  },
  date: {
    color: "#71717A",
    fontSize: 11,
    marginTop: 5,
  },
  divider: {
    height: 1,
    backgroundColor: "#383849",
    marginVertical: 10,
  },
  recordsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  recordCard: {
    width: "48%",
    backgroundColor: "#1C1C29",
    borderRadius: 17,
    padding: 16,
    marginBottom: 15,
    minHeight: 180,
  },
  recordValue: {
    fontSize: 22,
    fontWeight: "bold",
    marginTop: 14,
  },
  recordTitle: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "600",
    marginTop: 7,
  },
  recordDescription: {
    color: "#A1A1AA",
    fontSize: 11,
    marginTop: 8,
  },
  filtersContent: {
    gap: 10,
    paddingBottom: 20,
  },
  filterButton: {
    backgroundColor: "#1C1C29",
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#383849",
    paddingHorizontal: 17,
    paddingVertical: 11,
  },
  filterSelected: {
    backgroundColor: "#7C3AED",
    borderColor: "#7C3AED",
  },
  filterText: {
    color: "#A1A1AA",
    fontSize: 13,
    fontWeight: "600",
  },
  filterTextSelected: {
    color: "#FFFFFF",
  },
  exerciseCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 17,
    marginBottom: 17,
  },
  exerciseHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    marginBottom: 18,
  },
  exerciseIcon: {
    width: 50,
    height: 50,
    borderRadius: 13,
    backgroundColor: "#352B19",
    alignItems: "center",
    justifyContent: "center",
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  exerciseGroup: {
    color: "#A855F7",
    fontSize: 12,
    marginTop: 5,
  },
  badge: {
    backgroundColor: "#302044",
    borderRadius: 8,
    paddingHorizontal: 8,
    paddingVertical: 6,
  },
  badgeText: {
    color: "#A855F7",
    fontSize: 10,
    fontWeight: "600",
  },
  exerciseStats: {
    flexDirection: "row",
    gap: 7,
  },
  exerciseStat: {
    flex: 1,
    backgroundColor: "#101018",
    borderRadius: 11,
    paddingVertical: 13,
    paddingHorizontal: 5,
    alignItems: "center",
  },
  exerciseLabel: {
    color: "#A1A1AA",
    fontSize: 10,
    textAlign: "center",
  },
  exerciseValue: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
    textAlign: "center",
    marginTop: 8,
  },
  exerciseDate: {
    color: "#71717A",
    fontSize: 10,
    textAlign: "center",
    marginTop: 7,
  },
  emptyCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 30,
    alignItems: "center",
    marginBottom: 20,
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 17,
  },
  emptyText: {
    color: "#A1A1AA",
    fontSize: 13,
    lineHeight: 20,
    textAlign: "center",
    marginTop: 10,
  },
  loadingCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 35,
    alignItems: "center",
  },
  loadingText: {
    color: "#A1A1AA",
    fontSize: 14,
    marginTop: 15,
  },
  errorCard: {
    backgroundColor: "#3B1D26",
    borderRadius: 16,
    padding: 25,
    alignItems: "center",
  },
  errorText: {
    color: "#F87171",
    fontSize: 14,
    textAlign: "center",
    marginTop: 15,
  },
  retryButton: {
    backgroundColor: "#7C3AED",
    borderRadius: 12,
    paddingVertical: 13,
    paddingHorizontal: 22,
    marginTop: 20,
  },
  retryText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  infoCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 15,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 10,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  infoText: {
    color: "#A1A1AA",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6,
  },
});
