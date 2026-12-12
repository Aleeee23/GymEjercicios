import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";
import {
  DatosEjercicio,
  editarEjercicio,
  Ejercicio,
  eliminarEjercicio,
  obtenerEjercicios,
} from "../services/api";

export default function ProgresoScreen() {
  const { token } = useAuth();

  const [ejercicios, setEjercicios] = useState<Ejercicio[]>([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [eliminando, setEliminando] = useState<string | null>(null);
  const [editando, setEditando] = useState<Ejercicio | null>(null);
  const [error, setError] = useState("");
  const [errorEditor, setErrorEditor] = useState("");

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
          : "No se pudieron cargar los ejercicios.",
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

  const totalSeries = ejercicios.reduce(
    (total, ejercicio) => total + Number(ejercicio.series),
    0,
  );

  const totalRepeticiones = ejercicios.reduce(
    (total, ejercicio) =>
      total + Number(ejercicio.series) * Number(ejercicio.repeticiones),
    0,
  );

  const pesoMaximo = ejercicios.reduce(
    (maximo, ejercicio) => Math.max(maximo, Number(ejercicio.peso)),
    0,
  );

  function mostrarMensaje(mensaje: string) {
    if (Platform.OS === "web") {
      window.alert(mensaje);
    } else {
      Alert.alert("Gym Ejercicios", mensaje);
    }
  }

  function formatearFecha(fecha: string) {
    return new Date(fecha).toLocaleDateString("es-MX", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
  }

  function abrirEditor(ejercicio: Ejercicio) {
    setEditando({ ...ejercicio });
    setErrorEditor("");
  }

  function cerrarEditor() {
    if (guardando) return;

    setEditando(null);
    setErrorEditor("");
  }

  function actualizarCampo(campo: keyof DatosEjercicio, valor: string) {
    setEditando((actual) => (actual ? { ...actual, [campo]: valor } : null));
  }

  async function guardarCambios() {
    if (!editando || guardando) return;

    setErrorEditor("");

    if (!token) {
      setErrorEditor("No hay una sesión activa.");
      return;
    }

    if (editando.nombre.trim().length < 3) {
      setErrorEditor("Ingresa un nombre válido.");
      return;
    }

    if (!editando.grupo.trim()) {
      setErrorEditor("Ingresa el grupo muscular.");
      return;
    }

    if (
      !/^\d+$/.test(editando.series.trim()) ||
      !Number.isSafeInteger(Number(editando.series)) ||
      Number(editando.series) <= 0
    ) {
      setErrorEditor("Ingresa una cantidad válida de series.");
      return;
    }

    if (
      !/^\d+$/.test(editando.repeticiones.trim()) ||
      !Number.isSafeInteger(Number(editando.repeticiones)) ||
      Number(editando.repeticiones) <= 0
    ) {
      setErrorEditor("Ingresa una cantidad válida de repeticiones.");
      return;
    }

    const peso = editando.peso.trim().replace(",", ".");

    if (
      peso !== "" &&
      (!/^\d+(\.\d+)?$/.test(peso) || !Number.isFinite(Number(peso)))
    ) {
      setErrorEditor("Ingresa un peso válido.");
      return;
    }

    try {
      setGuardando(true);

      const respuesta = await editarEjercicio(token, editando.id, {
        nombre: editando.nombre.trim(),
        grupo: editando.grupo.trim(),
        series: editando.series.trim(),
        repeticiones: editando.repeticiones.trim(),
        peso,
      });

      setEjercicios((actuales) =>
        actuales.map((ejercicio) =>
          ejercicio.id === respuesta.ejercicio.id
            ? respuesta.ejercicio
            : ejercicio,
        ),
      );

      setEditando(null);

      mostrarMensaje("Ejercicio actualizado correctamente.");
    } catch (error) {
      setErrorEditor(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el ejercicio.",
      );
    } finally {
      setGuardando(false);
    }
  }

  async function borrarEjercicio(id: string) {
    if (eliminando) return;

    setError("");

    if (!token) {
      setError("No hay una sesión activa.");
      return;
    }

    try {
      setEliminando(id);

      await eliminarEjercicio(token, id);

      setEjercicios((actuales) =>
        actuales.filter((ejercicio) => ejercicio.id !== id),
      );

      mostrarMensaje("Ejercicio eliminado correctamente.");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo eliminar el ejercicio.",
      );
    } finally {
      setEliminando(null);
    }
  }

  function confirmarEliminar(ejercicio: Ejercicio) {
    if (Platform.OS === "web") {
      if (window.confirm(`¿Deseas eliminar ${ejercicio.nombre}?`)) {
        void borrarEjercicio(ejercicio.id);
      }
    } else {
      Alert.alert(
        "Eliminar ejercicio",
        `¿Deseas eliminar ${ejercicio.nombre}?`,
        [
          {
            text: "Cancelar",
            style: "cancel",
          },
          {
            text: "Eliminar",
            style: "destructive",
            onPress: () => {
              void borrarEjercicio(ejercicio.id);
            },
          },
        ],
      );
    }
  }

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={24} color="#FFFFFF" />

          <Text style={styles.backText}>Volver</Text>
        </TouchableOpacity>

        <View style={styles.header}>
          <Ionicons name="stats-chart" size={48} color="#A855F7" />

          <Text style={styles.title}>Mi progreso</Text>

          <Text style={styles.subtitle}>
            Consulta tus resultados de entrenamiento
          </Text>
        </View>

        <View style={styles.statsGrid}>
          {[
            {
              icon: "barbell" as const,
              valor: ejercicios.length,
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
            {
              icon: "trophy-outline" as const,
              valor: `${pesoMaximo} kg`,
              titulo: "Peso máximo",
            },
          ].map((dato) => (
            <View key={dato.titulo} style={styles.statCard}>
              <Ionicons name={dato.icon} size={30} color="#A855F7" />

              <Text style={styles.statValue}>{dato.valor}</Text>

              <Text style={styles.statLabel}>{dato.titulo}</Text>
            </View>
          ))}
        </View>

        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Historial de ejercicios</Text>

          <TouchableOpacity
            style={styles.refreshButton}
            onPress={() => void cargarEjercicios()}
            disabled={cargando || eliminando !== null || guardando}
          >
            <Ionicons name="refresh-outline" size={24} color="#A855F7" />
          </TouchableOpacity>
        </View>

        {error !== "" && (
          <View style={styles.errorCard}>
            <Ionicons name="alert-circle-outline" size={23} color="#F87171" />

            <Text style={styles.errorText}>{error}</Text>
          </View>
        )}

        {cargando ? (
          <View style={styles.emptyCard}>
            <ActivityIndicator size="large" color="#A855F7" />

            <Text style={styles.emptyText}>Cargando ejercicios...</Text>
          </View>
        ) : ejercicios.length === 0 && !error ? (
          <View style={styles.emptyCard}>
            <Ionicons name="clipboard-outline" size={55} color="#A855F7" />

            <Text style={styles.emptyTitle}>
              No tienes ejercicios registrados
            </Text>

            <Text style={styles.emptyText}>
              Registra tu primer ejercicio para comenzar.
            </Text>

            <TouchableOpacity
              style={styles.primaryButton}
              onPress={() => router.push("/registrar")}
            >
              <Text style={styles.primaryText}>Registrar ejercicio</Text>
            </TouchableOpacity>
          </View>
        ) : (
          ejercicios.map((ejercicio) => (
            <View key={ejercicio.id} style={styles.exerciseCard}>
              <View style={styles.exerciseHeader}>
                <View style={styles.exerciseIcon}>
                  <Ionicons name="barbell" size={28} color="#A855F7" />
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

              <View style={styles.dateRow}>
                <Ionicons name="calendar-outline" size={17} color="#A1A1AA" />

                <Text style={styles.dateText}>
                  {formatearFecha(ejercicio.fecha)}
                </Text>
              </View>

              <View style={styles.actions}>
                <TouchableOpacity
                  style={styles.editButton}
                  onPress={() => abrirEditor(ejercicio)}
                  disabled={eliminando !== null}
                >
                  <Ionicons name="create-outline" size={20} color="#A855F7" />

                  <Text style={styles.editText}>Editar</Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.deleteButton}
                  onPress={() => confirmarEliminar(ejercicio)}
                  disabled={eliminando !== null}
                >
                  {eliminando === ejercicio.id ? (
                    <ActivityIndicator color="#F87171" />
                  ) : (
                    <Ionicons name="trash-outline" size={20} color="#F87171" />
                  )}

                  <Text style={styles.deleteText}>Eliminar</Text>
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}

        <View style={styles.syncInfo}>
          <Ionicons name="cloud-outline" size={20} color="#A855F7" />

          <Text style={styles.syncText}>Historial almacenado en tu cuenta</Text>
        </View>
      </ScrollView>

      <Modal
        visible={editando !== null}
        transparent
        animationType="fade"
        onRequestClose={cerrarEditor}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>Editar ejercicio</Text>

                <TouchableOpacity onPress={cerrarEditor} disabled={guardando}>
                  <Ionicons name="close" size={28} color="#FFFFFF" />
                </TouchableOpacity>
              </View>

              {(
                [
                  {
                    campo: "nombre",
                    titulo: "Nombre del ejercicio",
                    teclado: "default",
                  },
                  {
                    campo: "grupo",
                    titulo: "Grupo muscular",
                    teclado: "default",
                  },
                  {
                    campo: "series",
                    titulo: "Series",
                    teclado: "number-pad",
                  },
                  {
                    campo: "repeticiones",
                    titulo: "Repeticiones",
                    teclado: "number-pad",
                  },
                  {
                    campo: "peso",
                    titulo: "Peso (kg)",
                    teclado: "decimal-pad",
                  },
                ] as const
              ).map((dato) => (
                <View key={dato.campo}>
                  <Text style={styles.label}>{dato.titulo}</Text>

                  <TextInput
                    style={styles.input}
                    value={editando?.[dato.campo] ?? ""}
                    onChangeText={(valor) => actualizarCampo(dato.campo, valor)}
                    keyboardType={dato.teclado}
                    editable={!guardando}
                  />
                </View>
              ))}

              {errorEditor !== "" && (
                <Text style={styles.editorError}>{errorEditor}</Text>
              )}

              <TouchableOpacity
                style={[styles.primaryButton, guardando && styles.disabled]}
                onPress={() => void guardarCambios()}
                disabled={guardando}
              >
                {guardando ? (
                  <ActivityIndicator color="#FFFFFF" />
                ) : (
                  <Ionicons name="save-outline" size={22} color="#FFFFFF" />
                )}

                <Text style={styles.primaryText}>
                  {guardando ? "Guardando..." : "Guardar cambios"}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.cancelButton}
                onPress={cerrarEditor}
                disabled={guardando}
              >
                <Text style={styles.cancelText}>Cancelar</Text>
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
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
    paddingTop: 55,
    paddingBottom: 45,
    width: "100%",
    maxWidth: 850,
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
    marginBottom: 20,
  },
  statCard: {
    width: "48%",
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 20,
    alignItems: "center",
    marginBottom: 14,
  },
  statValue: {
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "bold",
    marginTop: 12,
  },
  statLabel: {
    color: "#A1A1AA",
    fontSize: 12,
    marginTop: 5,
    textAlign: "center",
  },
  sectionHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
    flex: 1,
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
    marginBottom: 18,
  },
  exerciseHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  exerciseIcon: {
    width: 52,
    height: 52,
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
    fontSize: 18,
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
    marginTop: 20,
    marginBottom: 18,
  },
  exerciseStat: {
    flex: 1,
    backgroundColor: "#101018",
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 5,
    alignItems: "center",
  },
  exerciseValue: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
  },
  dateRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginBottom: 18,
  },
  dateText: {
    color: "#A1A1AA",
    fontSize: 12,
  },
  actions: {
    flexDirection: "row",
    gap: 10,
  },
  editButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#7C3AED",
    borderRadius: 12,
    padding: 13,
    gap: 7,
  },
  editText: {
    color: "#A855F7",
    fontSize: 14,
    fontWeight: "bold",
  },
  deleteButton: {
    flex: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: "#F87171",
    borderRadius: 12,
    padding: 13,
    gap: 7,
  },
  deleteText: {
    color: "#F87171",
    fontSize: 14,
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
    fontSize: 17,
    fontWeight: "bold",
    marginTop: 18,
    textAlign: "center",
  },
  emptyText: {
    color: "#A1A1AA",
    fontSize: 14,
    marginTop: 12,
    marginBottom: 20,
    textAlign: "center",
  },
  primaryButton: {
    backgroundColor: "#7C3AED",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  primaryText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  errorCard: {
    backgroundColor: "#3B1D26",
    borderRadius: 12,
    padding: 15,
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
    marginTop: 20,
  },
  syncText: {
    color: "#A1A1AA",
    fontSize: 12,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.8)",
    justifyContent: "center",
    alignItems: "center",
    padding: 20,
  },
  modalCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 20,
    padding: 22,
    width: "100%",
    maxWidth: 500,
    maxHeight: "90%",
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 25,
  },
  modalTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "bold",
  },
  label: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 8,
  },
  input: {
    backgroundColor: "#101018",
    color: "#FFFFFF",
    borderWidth: 1,
    borderColor: "#383849",
    borderRadius: 12,
    padding: 14,
    fontSize: 16,
    minHeight: 50,
    marginBottom: 18,
  },
  editorError: {
    color: "#F87171",
    fontSize: 13,
    marginBottom: 18,
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: "#383849",
    borderRadius: 12,
    padding: 15,
    alignItems: "center",
    marginTop: 12,
  },
  cancelText: {
    color: "#A1A1AA",
    fontSize: 15,
    fontWeight: "600",
  },
  disabled: {
    opacity: 0.6,
  },
});
