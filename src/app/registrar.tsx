import { Ionicons } from "@expo/vector-icons";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import {
  Alert,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

type Formulario = {
  nombre: string;
  grupo: string;
  series: string;
  repeticiones: string;
  peso: string;
  correo: string;
};

type Ejercicio = Formulario & {
  id: string;
  fecha: string;
};

const STORAGE_KEY = "@gym_ejercicios";

export default function RegistrarScreen() {
  const [guardando, setGuardando] = useState(false);

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<Formulario>({
    defaultValues: {
      nombre: "",
      grupo: "",
      series: "",
      repeticiones: "",
      peso: "",
      correo: "",
    },
  });

  const guardarEjercicio = async (datos: Formulario) => {
    if (guardando) return;

    try {
      setGuardando(true);

      const guardados = await AsyncStorage.getItem(STORAGE_KEY);
      const ejercicios: Ejercicio[] = guardados ? JSON.parse(guardados) : [];

      const nuevo: Ejercicio = {
        ...datos,
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`,
        fecha: new Date().toISOString(),
      };

      await AsyncStorage.setItem(
        STORAGE_KEY,
        JSON.stringify([...ejercicios, nuevo]),
      );

      reset();

      if (Platform.OS === "web") {
        window.alert("Ejercicio guardado correctamente");
      } else {
        Alert.alert("Guardado", "Ejercicio registrado correctamente");
      }

      router.replace("/progreso");
    } catch (error) {
      if (Platform.OS === "web") {
        window.alert("No se pudo guardar el ejercicio");
      } else {
        Alert.alert("Error", "No se pudo guardar el ejercicio");
      }
    } finally {
      setGuardando(false);
    }
  };

  return (
    <View style={styles.container}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={25} color="#FFFFFF" />
          <Text style={styles.backText}>Volver</Text>
        </TouchableOpacity>

        <View style={styles.heading}>
          <Ionicons name="barbell" size={45} color="#A855F7" />

          <Text style={styles.title}>Registrar ejercicio</Text>

          <Text style={styles.subtitle}>
            Agrega un ejercicio a tu entrenamiento
          </Text>
        </View>

        <View style={styles.form}>
          <Text style={styles.label}>Nombre del ejercicio *</Text>

          <Controller
            control={control}
            name="nombre"
            rules={{
              required: "El nombre es obligatorio",
              minLength: {
                value: 3,
                message: "Escribe al menos 3 caracteres",
              },
            }}
            render={({ field: { onChange, onBlur, value } }) => (
              <TextInput
                style={styles.input}
                placeholder="Ej. Press de banca"
                placeholderTextColor="#71717A"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
              />
            )}
          />

          {errors.nombre && (
            <Text style={styles.error}>{errors.nombre.message}</Text>
          )}

          <Text style={styles.label}>Grupo muscular *</Text>

          <Controller
            control={control}
            name="grupo"
            rules={{ required: "El grupo muscular es obligatorio" }}
            render={({ field: { onChange, value } }) => (
              <TextInput
                style={styles.input}
                placeholder="Ej. Pecho"
                placeholderTextColor="#71717A"
                value={value}
                onChangeText={onChange}
              />
            )}
          />

          {errors.grupo && (
            <Text style={styles.error}>{errors.grupo.message}</Text>
          )}

          <Text style={styles.label}>Series *</Text>

          <Controller
            control={control}
            name="series"
            rules={{
              required: "Las series son obligatorias",
              validate: (value) =>
                (/^\d+$/.test(value) && Number(value) > 0) ||
                "Ingresa un número entero mayor que cero",
            }}
            render={({ field: { onChange, value } }) => (
              <TextInput
                style={styles.input}
                placeholder="Ej. 4"
                placeholderTextColor="#71717A"
                keyboardType="numeric"
                value={value}
                onChangeText={onChange}
              />
            )}
          />

          {errors.series && (
            <Text style={styles.error}>{errors.series.message}</Text>
          )}

          <Text style={styles.label}>Repeticiones *</Text>

          <Controller
            control={control}
            name="repeticiones"
            rules={{
              required: "Las repeticiones son obligatorias",
              validate: (value) =>
                (/^\d+$/.test(value) && Number(value) > 0) ||
                "Ingresa un número entero mayor que cero",
            }}
            render={({ field: { onChange, value } }) => (
              <TextInput
                style={styles.input}
                placeholder="Ej. 12"
                placeholderTextColor="#71717A"
                keyboardType="numeric"
                value={value}
                onChangeText={onChange}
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
              validate: (value) =>
                !value ||
                (/^\d+([.,]\d+)?$/.test(value) &&
                  Number(value.replace(",", ".")) >= 0) ||
                "Ingresa un peso válido",
            }}
            render={({ field: { onChange, value } }) => (
              <TextInput
                style={styles.input}
                placeholder="Ej. 60"
                placeholderTextColor="#71717A"
                keyboardType="decimal-pad"
                value={value}
                onChangeText={onChange}
              />
            )}
          />

          {errors.peso && (
            <Text style={styles.error}>{errors.peso.message}</Text>
          )}

          <Text style={styles.label}>Correo electrónico (opcional)</Text>

          <Controller
            control={control}
            name="correo"
            rules={{
              pattern: {
                value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                message: "Ingresa un correo electrónico válido",
              },
            }}
            render={({ field: { onChange, value } }) => (
              <TextInput
                style={styles.input}
                placeholderTextColor="#71717A"
                keyboardType="email-address"
                autoCapitalize="none"
                value={value}
                onChangeText={onChange}
              />
            )}
          />

          {errors.correo && (
            <Text style={styles.error}>{errors.correo.message}</Text>
          )}

          <TouchableOpacity
            style={[styles.button, guardando && styles.buttonDisabled]}
            disabled={guardando}
            onPress={() => {
              void handleSubmit(guardarEjercicio)();
            }}
          >
            <Ionicons name="save-outline" size={22} color="#FFFFFF" />

            <Text style={styles.buttonText}>
              {guardando ? "Guardando..." : "Guardar ejercicio"}
            </Text>
          </TouchableOpacity>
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
  heading: {
    alignItems: "center",
    marginBottom: 35,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 26,
    fontWeight: "bold",
    marginTop: 15,
  },
  subtitle: {
    color: "#A1A1AA",
    fontSize: 14,
    marginTop: 10,
    textAlign: "center",
  },
  form: {
    backgroundColor: "#1C1C29",
    padding: 22,
    borderRadius: 20,
  },
  label: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 10,
    marginTop: 12,
  },
  input: {
    backgroundColor: "#101018",
    borderColor: "#383849",
    borderWidth: 1,
    borderRadius: 10,
    padding: 15,
    color: "#FFFFFF",
    fontSize: 15,
  },
  error: {
    color: "#F87171",
    fontSize: 12,
    marginTop: 6,
  },
  button: {
    backgroundColor: "#7C3AED",
    borderRadius: 12,
    padding: 17,
    marginTop: 30,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  buttonDisabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
});
