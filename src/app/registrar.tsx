import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { catalogo } from "../constants/catalogo";
import { useAuth } from "../context/AuthContext";
import { DatosEjercicio, registrarEjercicio } from "../services/api";

export default function RegistrarScreen() {
  const { token } = useAuth();

  const [mostrarCatalogo, setMostrarCatalogo] = useState(false);
  const [grupoSeleccionado, setGrupoSeleccionado] = useState("");
  const [guardando, setGuardando] = useState(false);
  const [errorServidor, setErrorServidor] = useState("");

  const {
    control,
    handleSubmit,
    setValue,
    reset,
    formState: { errors },
  } = useForm<DatosEjercicio>({
    defaultValues: {
      nombre: "",
      grupo: "",
      series: "",
      repeticiones: "",
      peso: "",
    },
  });

  function seleccionarGrupo(grupo: string) {
    setGrupoSeleccionado(grupo);

    setValue("grupo", grupo, {
      shouldValidate: true,
    });

    setValue("nombre", "");
  }

  function seleccionarEjercicio(nombre: string) {
    setValue("nombre", nombre, {
      shouldValidate: true,
    });

    setValue("grupo", grupoSeleccionado, {
      shouldValidate: true,
    });

    setMostrarCatalogo(false);
  }

  function mostrarMensaje(mensaje: string) {
    if (Platform.OS === "web") {
      window.alert(mensaje);
    } else {
      Alert.alert("Gym Ejercicios", mensaje);
    }
  }

  async function guardarEjercicio(datos: DatosEjercicio) {
    if (guardando) return;

    setErrorServidor("");

    if (!token) {
      setErrorServidor("No hay una sesión activa.");
      return;
    }

    try {
      setGuardando(true);

      await registrarEjercicio(token, {
        nombre: datos.nombre.trim(),
        grupo: datos.grupo.trim(),
        series: datos.series.trim(),
        repeticiones: datos.repeticiones.trim(),
        peso: datos.peso.trim().replace(",", "."),
      });

      reset();
      setGrupoSeleccionado("");
      setMostrarCatalogo(false);

      mostrarMensaje("Ejercicio registrado correctamente.");

      router.replace("/");
    } catch (error) {
      setErrorServidor(
        error instanceof Error
          ? error.message
          : "No se pudo registrar el ejercicio.",
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <TouchableOpacity
        style={styles.back}
        onPress={() => router.back()}
        disabled={guardando}
      >
        <Ionicons name="arrow-back" size={24} color="#FFFFFF" />

        <Text style={styles.backText}>Volver</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <Ionicons name="barbell" size={48} color="#A855F7" />

        <Text style={styles.title}>Registrar ejercicio</Text>

        <Text style={styles.subtitle}>
          Agrega un ejercicio a tu entrenamiento
        </Text>
      </View>

      <TouchableOpacity
        style={styles.catalogButton}
        onPress={() => setMostrarCatalogo(!mostrarCatalogo)}
        disabled={guardando}
      >
        <Ionicons name="list-outline" size={25} color="#A855F7" />

        <Text style={styles.catalogButtonText}>Catálogo de ejercicios</Text>

        <Ionicons
          name={mostrarCatalogo ? "chevron-up" : "chevron-down"}
          size={22}
          color="#A855F7"
        />
      </TouchableOpacity>

      {mostrarCatalogo && (
        <View style={styles.catalogCard}>
          <Text style={styles.sectionTitle}>Selecciona un grupo muscular</Text>

          <View style={styles.groups}>
            {Object.keys(catalogo).map((grupo) => (
              <TouchableOpacity
                key={grupo}
                style={[
                  styles.groupButton,
                  grupoSeleccionado === grupo && styles.groupSelected,
                ]}
                onPress={() => seleccionarGrupo(grupo)}
                disabled={guardando}
              >
                <Text
                  style={[
                    styles.groupText,
                    grupoSeleccionado === grupo && styles.groupTextSelected,
                  ]}
                >
                  {grupo}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {grupoSeleccionado !== "" && (
            <View style={styles.exerciseList}>
              <Text style={styles.sectionTitle}>
                Ejercicios de {grupoSeleccionado}
              </Text>

              {catalogo[grupoSeleccionado]?.map((ejercicio) => (
                <TouchableOpacity
                  key={ejercicio}
                  style={styles.exerciseItem}
                  onPress={() => seleccionarEjercicio(ejercicio)}
                  disabled={guardando}
                >
                  <Ionicons name="barbell-outline" size={22} color="#A855F7" />

                  <Text style={styles.exerciseText}>{ejercicio}</Text>

                  <Ionicons
                    name="add-circle-outline"
                    size={24}
                    color="#A855F7"
                  />
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      )}

      <View style={styles.formCard}>
        <Text style={styles.sectionTitle}>Datos del ejercicio</Text>

        <Text style={styles.label}>Nombre del ejercicio</Text>

        <Controller
          control={control}
          name="nombre"
          rules={{
            required: "Ingresa el nombre del ejercicio.",
            validate: (valor) =>
              valor.trim().length >= 3 ||
              "El nombre debe tener al menos 3 caracteres.",
          }}
          render={({ field: { onChange, value } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              editable={!guardando}
              maxLength={150}
            />
          )}
        />

        {errors.nombre && (
          <Text style={styles.error}>{errors.nombre.message}</Text>
        )}

        <Text style={styles.label}>Grupo muscular</Text>

        <Controller
          control={control}
          name="grupo"
          rules={{
            required: "Ingresa el grupo muscular.",
            validate: (valor) =>
              valor.trim().length > 0 || "Ingresa el grupo muscular.",
          }}
          render={({ field: { onChange, value } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              editable={!guardando}
              maxLength={100}
            />
          )}
        />

        {errors.grupo && (
          <Text style={styles.error}>{errors.grupo.message}</Text>
        )}

        <Text style={styles.label}>Series</Text>

        <Controller
          control={control}
          name="series"
          rules={{
            required: "Ingresa la cantidad de series.",
            validate: (valor) =>
              (/^\d+$/.test(valor.trim()) &&
                Number.isSafeInteger(Number(valor)) &&
                Number(valor) > 0) ||
              "Ingresa una cantidad válida.",
          }}
          render={({ field: { onChange, value } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              keyboardType="number-pad"
              editable={!guardando}
            />
          )}
        />

        {errors.series && (
          <Text style={styles.error}>{errors.series.message}</Text>
        )}

        <Text style={styles.label}>Repeticiones</Text>

        <Controller
          control={control}
          name="repeticiones"
          rules={{
            required: "Ingresa las repeticiones.",
            validate: (valor) =>
              (/^\d+$/.test(valor.trim()) &&
                Number.isSafeInteger(Number(valor)) &&
                Number(valor) > 0) ||
              "Ingresa una cantidad válida.",
          }}
          render={({ field: { onChange, value } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              keyboardType="number-pad"
              editable={!guardando}
            />
          )}
        />

        {errors.repeticiones && (
          <Text style={styles.error}>{errors.repeticiones.message}</Text>
        )}

        <Text style={styles.label}>Peso (kg)</Text>

        <Controller
          control={control}
          name="peso"
          rules={{
            validate: (valor) =>
              valor.trim() === "" ||
              (/^\d+([.,]\d+)?$/.test(valor.trim()) &&
                Number.isFinite(Number(valor.replace(",", ".")))) ||
              "Ingresa un peso válido.",
          }}
          render={({ field: { onChange, value } }) => (
            <TextInput
              style={styles.input}
              value={value}
              onChangeText={onChange}
              keyboardType="decimal-pad"
              editable={!guardando}
            />
          )}
        />

        {errors.peso && <Text style={styles.error}>{errors.peso.message}</Text>}

        <Text style={styles.optional}>El peso es opcional.</Text>
      </View>

      {errorServidor !== "" && (
        <View style={styles.errorCard}>
          <Ionicons name="alert-circle-outline" size={23} color="#F87171" />

          <Text style={styles.serverError}>{errorServidor}</Text>
        </View>
      )}

      <TouchableOpacity
        style={[styles.saveButton, guardando && styles.disabled]}
        onPress={handleSubmit(guardarEjercicio)}
        disabled={guardando}
      >
        {guardando ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Ionicons name="save-outline" size={23} color="#FFFFFF" />
        )}

        <Text style={styles.saveText}>
          {guardando ? "Guardando..." : "Guardar ejercicio"}
        </Text>
      </TouchableOpacity>

      <View style={styles.syncInfo}>
        <Ionicons name="cloud-done-outline" size={20} color="#A855F7" />

        <Text style={styles.syncText}>
          Los ejercicios se guardan en tu cuenta
        </Text>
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
    maxWidth: 700,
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
    fontSize: 27,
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
  catalogButton: {
    backgroundColor: "#1C1C29",
    borderWidth: 1,
    borderColor: "#7C3AED",
    borderRadius: 14,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 18,
  },
  catalogButtonText: {
    flex: 1,
    color: "#A855F7",
    fontSize: 16,
    fontWeight: "bold",
  },
  catalogCard: {
    backgroundColor: "#1C1C29",
    padding: 18,
    borderRadius: 18,
    marginBottom: 20,
  },
  sectionTitle: {
    color: "#A855F7",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 18,
  },
  groups: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  groupButton: {
    backgroundColor: "#101018",
    borderWidth: 1,
    borderColor: "#383849",
    borderRadius: 10,
    paddingHorizontal: 15,
    paddingVertical: 12,
  },
  groupSelected: {
    backgroundColor: "#7C3AED",
    borderColor: "#7C3AED",
  },
  groupText: {
    color: "#A1A1AA",
    fontSize: 14,
    fontWeight: "600",
  },
  groupTextSelected: {
    color: "#FFFFFF",
  },
  exerciseList: {
    marginTop: 25,
  },
  exerciseItem: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#101018",
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    gap: 12,
  },
  exerciseText: {
    color: "#FFFFFF",
    fontSize: 14,
    flex: 1,
  },
  formCard: {
    backgroundColor: "#1C1C29",
    padding: 20,
    borderRadius: 18,
    marginBottom: 20,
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
  optional: {
    color: "#A1A1AA",
    fontSize: 12,
  },
  error: {
    color: "#F87171",
    fontSize: 12,
    marginTop: -10,
    marginBottom: 15,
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
  serverError: {
    color: "#F87171",
    fontSize: 13,
    flex: 1,
  },
  saveButton: {
    backgroundColor: "#7C3AED",
    padding: 18,
    borderRadius: 14,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  saveText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  disabled: {
    opacity: 0.6,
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
});
