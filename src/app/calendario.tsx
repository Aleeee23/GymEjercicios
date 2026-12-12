import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import { Ejercicio, obtenerEjercicios } from "../services/api";

const meses = [
  "Enero",
  "Febrero",
  "Marzo",
  "Abril",
  "Mayo",
  "Junio",
  "Julio",
  "Agosto",
  "Septiembre",
  "Octubre",
  "Noviembre",
  "Diciembre",
];

const diasSemana = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function obtenerFecha(fecha: Date) {
  const anio = fecha.getFullYear();
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");

  return `${anio}-${mes}-${dia}`;
}

export default function CalendarioScreen() {
  const { token } = useAuth();

  const [ejercicios, setEjercicios] = useState<Ejercicio[]>([]);
  const [mesActual, setMesActual] = useState(new Date());
  const [fechaSeleccionada, setFechaSeleccionada] = useState(
    obtenerFecha(new Date()),
  );
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargarEjercicios = useCallback(async () => {
    setCargando(true);
    setError("");

    try {
      if (!token) {
        throw new Error("No hay una sesión activa.");
      }

      const respuesta = await obtenerEjercicios(token);

      setEjercicios(respuesta.ejercicios);
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudieron cargar los entrenamientos.",
      );
    } finally {
      setCargando(false);
    }
  }, [token]);

  useFocusEffect(
    useCallback(() => {
      void cargarEjercicios();
    }, [cargarEjercicios]),
  );

  const anio = mesActual.getFullYear();
  const mes = mesActual.getMonth();

  const primerDia = new Date(anio, mes, 1).getDay();

  const espacios = (primerDia + 6) % 7;

  const totalDias = new Date(anio, mes + 1, 0).getDate();

  const totalCeldas = Math.ceil((espacios + totalDias) / 7) * 7;

  const dias = Array.from({ length: totalCeldas }, (_, indice) => {
    const dia = indice - espacios + 1;

    return dia > 0 && dia <= totalDias ? dia : null;
  });

  const hoy = obtenerFecha(new Date());

  const fechasEntrenadas = new Set(
    ejercicios.map((ejercicio) => obtenerFecha(new Date(ejercicio.fecha))),
  );

  const ejerciciosMes = ejercicios.filter((ejercicio) => {
    const fecha = new Date(ejercicio.fecha);

    return fecha.getFullYear() === anio && fecha.getMonth() === mes;
  });

  const diasEntrenados = new Set(
    ejerciciosMes.map((ejercicio) => obtenerFecha(new Date(ejercicio.fecha))),
  ).size;

  const totalSeries = ejerciciosMes.reduce(
    (total, ejercicio) => total + Number(ejercicio.series),
    0,
  );

  const totalRepeticiones = ejerciciosMes.reduce(
    (total, ejercicio) =>
      total + Number(ejercicio.series) * Number(ejercicio.repeticiones),
    0,
  );

  const ejerciciosDia = ejercicios.filter(
    (ejercicio) =>
      obtenerFecha(new Date(ejercicio.fecha)) === fechaSeleccionada,
  );

  function cambiarMes(cantidad: number) {
    const nuevaFecha = new Date(anio, mes + cantidad, 1);

    setMesActual(nuevaFecha);
    setFechaSeleccionada(obtenerFecha(nuevaFecha));
  }

  function seleccionarHoy() {
    const fecha = new Date();

    setMesActual(fecha);
    setFechaSeleccionada(obtenerFecha(fecha));
  }

  function formatearFecha(fecha: string) {
    const [anio, mes, dia] = fecha.split("-").map(Number);

    return new Date(anio, mes - 1, dia).toLocaleDateString("es-MX", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity style={styles.back} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color="#FFFFFF" />

        <Text style={styles.backText}>Volver</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <Ionicons name="calendar" size={48} color="#A855F7" />

        <Text style={styles.title}>Calendario de entrenamiento</Text>

        <Text style={styles.subtitle}>Consulta tus días de entrenamiento</Text>
      </View>

      <View style={styles.statsGrid}>
        {[
          {
            icon: "calendar-outline" as const,
            valor: diasEntrenados,
            titulo: "Días entrenados",
          },
          {
            icon: "barbell-outline" as const,
            valor: ejerciciosMes.length,
            titulo: "Ejercicios",
          },
          {
            icon: "layers-outline" as const,
            valor: totalSeries,
            titulo: "Series",
          },
          {
            icon: "repeat-outline" as const,
            valor: totalRepeticiones,
            titulo: "Repeticiones",
          },
        ].map((dato) => (
          <View key={dato.titulo} style={styles.statCard}>
            <Ionicons name={dato.icon} size={28} color="#A855F7" />

            <Text style={styles.statValue}>{dato.valor}</Text>

            <Text style={styles.statLabel}>{dato.titulo}</Text>
          </View>
        ))}
      </View>

      <View style={styles.calendarCard}>
        <View style={styles.monthHeader}>
          <TouchableOpacity
            style={styles.arrowButton}
            onPress={() => cambiarMes(-1)}
          >
            <Ionicons name="chevron-back" size={24} color="#A855F7" />
          </TouchableOpacity>

          <Text style={styles.monthTitle}>
            {meses[mes]} {anio}
          </Text>

          <TouchableOpacity
            style={styles.arrowButton}
            onPress={() => cambiarMes(1)}
          >
            <Ionicons name="chevron-forward" size={24} color="#A855F7" />
          </TouchableOpacity>
        </View>

        <View style={styles.weekRow}>
          {diasSemana.map((dia) => (
            <View key={dia} style={styles.weekCell}>
              <Text style={styles.weekText}>{dia}</Text>
            </View>
          ))}
        </View>

        <View style={styles.daysGrid}>
          {dias.map((dia, indice) => {
            if (dia === null) {
              return <View key={`vacio-${indice}`} style={styles.dayCell} />;
            }

            const fecha = obtenerFecha(new Date(anio, mes, dia));

            const entrenado = fechasEntrenadas.has(fecha);
            const seleccionado = fecha === fechaSeleccionada;
            const esHoy = fecha === hoy;

            return (
              <View key={fecha} style={styles.dayCell}>
                <TouchableOpacity
                  style={[
                    styles.dayButton,
                    entrenado && styles.trainedDay,
                    esHoy && styles.todayDay,
                    seleccionado && styles.selectedDay,
                  ]}
                  onPress={() => setFechaSeleccionada(fecha)}
                >
                  <Text
                    style={[
                      styles.dayText,
                      entrenado && styles.trainedText,
                      seleccionado && styles.selectedText,
                    ]}
                  >
                    {dia}
                  </Text>

                  {entrenado && (
                    <View
                      style={[styles.dot, seleccionado && styles.selectedDot]}
                    />
                  )}
                </TouchableOpacity>
              </View>
            );
          })}
        </View>

        <View style={styles.legend}>
          <View style={styles.legendItem}>
            <View style={styles.legendTrained} />

            <Text style={styles.legendText}>Entrenamiento</Text>
          </View>

          <View style={styles.legendItem}>
            <View style={styles.legendToday} />

            <Text style={styles.legendText}>Hoy</Text>
          </View>

          <View style={styles.legendItem}>
            <View style={styles.legendSelected} />

            <Text style={styles.legendText}>Seleccionado</Text>
          </View>
        </View>

        <TouchableOpacity style={styles.todayButton} onPress={seleccionarHoy}>
          <Ionicons name="today-outline" size={20} color="#FFFFFF" />

          <Text style={styles.todayText}>Ir a hoy</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.sectionHeader}>
        <View style={styles.sectionInfo}>
          <Text style={styles.sectionTitle}>Entrenamientos del día</Text>

          <Text style={styles.selectedDate}>
            {formatearFecha(fechaSeleccionada)}
          </Text>
        </View>

        <TouchableOpacity
          style={styles.refreshButton}
          onPress={() => void cargarEjercicios()}
          disabled={cargando}
        >
          <Ionicons name="refresh-outline" size={24} color="#A855F7" />
        </TouchableOpacity>
      </View>

      {error !== "" && (
        <View style={styles.errorCard}>
          <Ionicons name="alert-circle-outline" size={24} color="#F87171" />

          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {cargando ? (
        <View style={styles.emptyCard}>
          <ActivityIndicator size="large" color="#A855F7" />

          <Text style={styles.emptyText}>Cargando entrenamientos...</Text>
        </View>
      ) : error ? null : ejerciciosDia.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="calendar-clear-outline" size={48} color="#A855F7" />

          <Text style={styles.emptyTitle}>Sin entrenamientos</Text>

          <Text style={styles.emptyText}>
            No hay ejercicios registrados en este día.
          </Text>
        </View>
      ) : (
        ejerciciosDia.map((ejercicio) => (
          <View key={ejercicio.id} style={styles.exerciseCard}>
            <View style={styles.exerciseHeader}>
              <View style={styles.exerciseIcon}>
                <Ionicons name="barbell" size={27} color="#A855F7" />
              </View>

              <View style={styles.exerciseInfo}>
                <Text style={styles.exerciseName}>{ejercicio.nombre}</Text>

                <Text style={styles.exerciseGroup}>{ejercicio.grupo}</Text>
              </View>
            </View>

            <View style={styles.exerciseStats}>
              <View style={styles.exerciseStat}>
                <Text style={styles.exerciseValue}>{ejercicio.series}</Text>

                <Text style={styles.statLabel}>Series</Text>
              </View>

              <View style={styles.exerciseStat}>
                <Text style={styles.exerciseValue}>
                  {ejercicio.repeticiones}
                </Text>

                <Text style={styles.statLabel}>Repeticiones</Text>
              </View>

              <View style={styles.exerciseStat}>
                <Text style={styles.exerciseValue}>{ejercicio.peso} kg</Text>

                <Text style={styles.statLabel}>Peso</Text>
              </View>
            </View>
          </View>
        ))
      )}

      <View style={styles.syncInfo}>
        <Ionicons name="cloud-outline" size={20} color="#A855F7" />

        <Text style={styles.syncText}>Calendario conectado con tu cuenta</Text>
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
    fontSize: 26,
    fontWeight: "bold",
    marginTop: 15,
    textAlign: "center",
  },
  subtitle: {
    color: "#A1A1AA",
    fontSize: 14,
    marginTop: 8,
    textAlign: "center",
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 15,
  },
  statCard: {
    width: "48%",
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 18,
    alignItems: "center",
    marginBottom: 14,
  },
  statValue: {
    color: "#FFFFFF",
    fontSize: 25,
    fontWeight: "bold",
    marginTop: 10,
  },
  statLabel: {
    color: "#A1A1AA",
    fontSize: 12,
    marginTop: 5,
    textAlign: "center",
  },
  calendarCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 20,
    padding: 15,
    marginBottom: 28,
  },
  monthHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 22,
  },
  arrowButton: {
    backgroundColor: "#101018",
    borderRadius: 12,
    padding: 10,
  },
  monthTitle: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "bold",
  },
  weekRow: {
    flexDirection: "row",
    marginBottom: 12,
  },
  weekCell: {
    width: "14.2857%",
    alignItems: "center",
  },
  weekText: {
    color: "#A1A1AA",
    fontSize: 12,
    fontWeight: "600",
  },
  daysGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
  },
  dayCell: {
    width: "14.2857%",
    aspectRatio: 1,
    padding: 3,
  },
  dayButton: {
    flex: 1,
    backgroundColor: "#101018",
    borderRadius: 10,
    borderWidth: 1,
    borderColor: "transparent",
    alignItems: "center",
    justifyContent: "center",
  },
  dayText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "600",
  },
  trainedDay: {
    backgroundColor: "#302044",
  },
  trainedText: {
    color: "#C084FC",
  },
  todayDay: {
    borderColor: "#A855F7",
  },
  selectedDay: {
    backgroundColor: "#7C3AED",
    borderColor: "#C084FC",
  },
  selectedText: {
    color: "#FFFFFF",
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: "#A855F7",
    marginTop: 3,
  },
  selectedDot: {
    backgroundColor: "#FFFFFF",
  },
  legend: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "center",
    gap: 12,
    marginTop: 20,
    marginBottom: 20,
  },
  legendItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  legendTrained: {
    width: 11,
    height: 11,
    backgroundColor: "#302044",
    borderRadius: 3,
    borderWidth: 1,
    borderColor: "#A855F7",
  },
  legendToday: {
    width: 11,
    height: 11,
    borderWidth: 1,
    borderColor: "#A855F7",
    borderRadius: 3,
  },
  legendSelected: {
    width: 11,
    height: 11,
    backgroundColor: "#7C3AED",
    borderRadius: 3,
  },
  legendText: {
    color: "#A1A1AA",
    fontSize: 10,
  },
  todayButton: {
    backgroundColor: "#7C3AED",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 8,
  },
  todayText: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
    gap: 10,
  },
  sectionInfo: {
    flex: 1,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
  },
  selectedDate: {
    color: "#A855F7",
    fontSize: 14,
    marginTop: 6,
  },
  refreshButton: {
    backgroundColor: "#1C1C29",
    padding: 12,
    borderRadius: 12,
  },
  exerciseCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 18,
    marginBottom: 15,
  },
  exerciseHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  exerciseIcon: {
    width: 50,
    height: 50,
    backgroundColor: "#302044",
    borderRadius: 14,
    alignItems: "center",
    justifyContent: "center",
  },
  exerciseInfo: {
    flex: 1,
  },
  exerciseName: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
  },
  exerciseGroup: {
    color: "#A855F7",
    fontSize: 13,
    marginTop: 5,
  },
  exerciseStats: {
    flexDirection: "row",
    gap: 8,
    marginTop: 18,
  },
  exerciseStat: {
    flex: 1,
    backgroundColor: "#101018",
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 4,
    alignItems: "center",
  },
  exerciseValue: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },
  emptyCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 30,
    alignItems: "center",
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 15,
  },
  emptyText: {
    color: "#A1A1AA",
    fontSize: 13,
    marginTop: 10,
    textAlign: "center",
  },
  errorCard: {
    backgroundColor: "#3B1D26",
    padding: 15,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 18,
  },
  errorText: {
    color: "#F87171",
    fontSize: 13,
    flex: 1,
  },
  syncInfo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 25,
  },
  syncText: {
    color: "#A1A1AA",
    fontSize: 12,
  },
});
