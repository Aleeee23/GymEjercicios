import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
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

type Ejercicio = {
  id: string;
  nombre: string;
  grupo: string;
  series: string;
  repeticiones: string;
  peso: string;
  correo: string;
  fecha: string;
};

const STORAGE_KEY = "@gym_ejercicios";

export default function ProgresoScreen() {
  const [ejercicios, setEjercicios] = useState<Ejercicio[]>([]);
  const [cargando, setCargando] = useState(true);

  const cargarEjercicios = useCallback(async () => {
    try {
      setCargando(true);

      const datos = await AsyncStorage.getItem(STORAGE_KEY);

      const lista: Ejercicio[] = datos ? JSON.parse(datos) : [];

      setEjercicios(Array.isArray(lista) ? lista : []);
    } catch (error) {
      console.error("Error al cargar ejercicios:", error);
      setEjercicios([]);
    } finally {
      setCargando(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      cargarEjercicios();
    }, [cargarEjercicios]),
  );

  const eliminarEjercicio = async (id: string) => {
    try {
      const nuevaLista = ejercicios.filter((ejercicio) => ejercicio.id !== id);

      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(nuevaLista));

      setEjercicios(nuevaLista);
    } catch (error) {
      Alert.alert("Error", "No se pudo eliminar el ejercicio");
    }
  };

  const confirmarEliminar = (id: string) => {
    if (Platform.OS === "web") {
      if (window.confirm("¿Deseas eliminar este ejercicio?")) {
        eliminarEjercicio(id);
      }
    } else {
      Alert.alert("Eliminar ejercicio", "¿Deseas eliminar este ejercicio?", [
        { text: "Cancelar", style: "cancel" },
        {
          text: "Eliminar",
          style: "destructive",
          onPress: () => eliminarEjercicio(id),
        },
      ]);
    }
  };

  const totalEjercicios = ejercicios.length;

  const totalSeries = ejercicios.reduce(
    (total, ejercicio) => total + (Number(ejercicio.series) || 0),
    0,
  );

  const totalRepeticiones = ejercicios.reduce(
    (total, ejercicio) =>
      total +
      (Number(ejercicio.series) || 0) * (Number(ejercicio.repeticiones) || 0),
    0,
  );

  const formatearFecha = (fecha: string) => {
    const valor = new Date(fecha);

    if (Number.isNaN(valor.getTime())) {
      return "Fecha no disponible";
    }

    return valor.toLocaleDateString("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
    });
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
          <Ionicons name="stats-chart" size={45} color="#A855F7" />

          <Text style={styles.title}>Mi progreso</Text>

          <Text style={styles.subtitle}>
            Consulta tus ejercicios registrados
          </Text>
        </View>

        {cargando ? (
          <ActivityIndicator size="large" color="#A855F7" />
        ) : (
          <>
            <View style={styles.stats}>
              <View style={styles.statCard}>
                <Ionicons name="barbell" size={28} color="#A855F7" />
                <Text style={styles.statNumber}>{totalEjercicios}</Text>
                <Text style={styles.statLabel}>Ejercicios</Text>
              </View>

              <View style={styles.statCard}>
                <Ionicons name="layers" size={28} color="#A855F7" />
                <Text style={styles.statNumber}>{totalSeries}</Text>
                <Text style={styles.statLabel}>Series</Text>
              </View>

              <View style={styles.statCard}>
                <Ionicons name="fitness" size={28} color="#A855F7" />
                <Text style={styles.statNumber}>{totalRepeticiones}</Text>
                <Text style={styles.statLabel}>Repeticiones</Text>
              </View>
            </View>

            <Text style={styles.sectionTitle}>Historial de ejercicios</Text>

            {ejercicios.length === 0 ? (
              <View style={styles.emptyCard}>
                <Ionicons
                  name="document-text-outline"
                  size={48}
                  color="#A855F7"
                />

                <Text style={styles.emptyTitle}>
                  No hay ejercicios registrados
                </Text>

                <Text style={styles.emptyDescription}>
                  Cuando registres un ejercicio, aparecerá aquí.
                </Text>

                <TouchableOpacity
                  style={styles.addButton}
                  onPress={() => router.push("/registrar")}
                >
                  <Text style={styles.addButtonText}>Registrar ejercicio</Text>
                </TouchableOpacity>
              </View>
            ) : (
              ejercicios
                .slice()
                .reverse()
                .map((ejercicio) => (
                  <View key={ejercicio.id} style={styles.exerciseCard}>
                    <View style={styles.exerciseHeader}>
                      <View style={styles.exerciseInfo}>
                        <Text style={styles.exerciseName}>
                          {ejercicio.nombre}
                        </Text>

                        <Text style={styles.exerciseGroup}>
                          {ejercicio.grupo}
                        </Text>
                      </View>

                      <TouchableOpacity
                        onPress={() => confirmarEliminar(ejercicio.id)}
                      >
                        <Ionicons
                          name="trash-outline"
                          size={23}
                          color="#F87171"
                        />
                      </TouchableOpacity>
                    </View>

                    <View style={styles.exerciseDetails}>
                      <Text style={styles.detailText}>
                        Series: {ejercicio.series}
                      </Text>

                      <Text style={styles.detailText}>
                        Repeticiones: {ejercicio.repeticiones}
                      </Text>

                      <Text style={styles.detailText}>
                        Peso: {ejercicio.peso || "0"} kg
                      </Text>
                    </View>

                    <Text style={styles.date}>
                      {formatearFecha(ejercicio.fecha)}
                    </Text>
                  </View>
                ))
            )}

            {ejercicios.length > 0 && (
              <TouchableOpacity
                style={styles.addButton}
                onPress={() => router.push("/registrar")}
              >
                <Ionicons name="add-circle-outline" size={22} color="#FFFFFF" />
                <Text style={styles.addButtonText}>Agregar otro ejercicio</Text>
              </TouchableOpacity>
            )}
          </>
        )}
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
    maxWidth: 850,
    alignSelf: "center",
  },
  back: {
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 25,
  },
  backText: {
    color: "#FFFFFF",
    marginLeft: 10,
    fontSize: 16,
  },
  header: {
    alignItems: "center",
    marginBottom: 35,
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
    marginTop: 10,
    textAlign: "center",
  },
  stats: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 35,
    gap: 10,
  },
  statCard: {
    flex: 1,
    backgroundColor: "#1C1C29",
    paddingVertical: 22,
    paddingHorizontal: 8,
    borderRadius: 15,
    alignItems: "center",
  },
  statNumber: {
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
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 20,
  },
  emptyCard: {
    backgroundColor: "#1C1C29",
    padding: 35,
    borderRadius: 18,
    alignItems: "center",
  },
  emptyTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 20,
    textAlign: "center",
  },
  emptyDescription: {
    color: "#A1A1AA",
    fontSize: 14,
    textAlign: "center",
    marginTop: 10,
    marginBottom: 20,
  },
  exerciseCard: {
    backgroundColor: "#1C1C29",
    padding: 20,
    borderRadius: 16,
    marginBottom: 15,
  },
  exerciseHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
  },
  exerciseInfo: {
    flex: 1,
    marginRight: 15,
  },
  exerciseName: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },
  exerciseGroup: {
    color: "#A855F7",
    fontSize: 14,
    marginTop: 5,
  },
  exerciseDetails: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 15,
    marginTop: 20,
  },
  detailText: {
    color: "#D4D4D8",
    fontSize: 13,
  },
  date: {
    color: "#71717A",
    fontSize: 12,
    marginTop: 18,
  },
  addButton: {
    backgroundColor: "#7C3AED",
    padding: 17,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    flexDirection: "row",
    gap: 10,
    marginTop: 15,
  },
  addButtonText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
});
