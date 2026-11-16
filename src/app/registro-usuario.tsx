import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import { registrarUsuario } from "../services/api";

export default function RegistroUsuarioScreen() {
  const [nombre, setNombre] = useState("");
  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [confirmarPassword, setConfirmarPassword] = useState("");
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");
  const [exito, setExito] = useState(false);

  async function registrar() {
    setError("");

    if (!nombre.trim() || !correo.trim() || !password || !confirmarPassword) {
      setError("Todos los campos son obligatorios.");
      return;
    }

    if (nombre.trim().length > 100) {
      setError("El nombre es demasiado largo.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
      setError("Ingresa un correo electrónico válido.");
      return;
    }

    if (password.length < 8 || password.length > 72) {
      setError("La contraseña debe tener entre 8 y 72 caracteres.");
      return;
    }

    if (password !== confirmarPassword) {
      setError("Las contraseñas no coinciden.");
      return;
    }

    setCargando(true);

    try {
      await registrarUsuario(
        nombre.trim(),
        correo.trim(),
        password,
        confirmarPassword,
      );

      setExito(true);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "No se pudo registrar el usuario.",
      );
    } finally {
      setCargando(false);
    }
  }

  if (exito) {
    return (
      <View style={styles.successContainer}>
        <Ionicons name="checkmark-circle" size={75} color="#A855F7" />
        <Text style={styles.title}>Registro exitoso</Text>
        <Text style={styles.description}>
          Tu cuenta se creó correctamente. Ahora puedes iniciar sesión.
        </Text>
        <TouchableOpacity
          style={styles.button}
          onPress={() => router.replace("/login")}
        >
          <Text style={styles.buttonText}>Ir al login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <TouchableOpacity style={styles.back} onPress={() => router.back()}>
          <Ionicons name="arrow-back" size={25} color="#FFFFFF" />
        </TouchableOpacity>

        <View style={styles.logo}>
          <Ionicons name="barbell" size={42} color="#A855F7" />
          <Text style={styles.appName}>Gym Ejercicios</Text>
        </View>

        <Text style={styles.title}>Crear cuenta</Text>
        <Text style={styles.description}>
          Regístrate para comenzar a llevar el control de tus entrenamientos.
        </Text>

        <Text style={styles.label}>Nombre completo</Text>
        <TextInput
          style={styles.input}
          placeholderTextColor="#71717A"
          value={nombre}
          onChangeText={setNombre}
          autoCapitalize="words"
          editable={!cargando}
        />

        <Text style={styles.label}>Correo electrónico</Text>
        <TextInput
          style={styles.input}
          placeholderTextColor="#71717A"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
          value={correo}
          onChangeText={setCorreo}
          editable={!cargando}
        />

        <Text style={styles.label}>Contraseña</Text>
        <TextInput
          style={styles.input}
          placeholderTextColor="#71717A"
          secureTextEntry
          value={password}
          onChangeText={setPassword}
          editable={!cargando}
        />

        <Text style={styles.label}>Confirmar contraseña</Text>
        <TextInput
          style={styles.input}
          placeholderTextColor="#71717A"
          secureTextEntry
          value={confirmarPassword}
          onChangeText={setConfirmarPassword}
          editable={!cargando}
        />

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.button, cargando && styles.disabled]}
          onPress={registrar}
          disabled={cargando}
        >
          {cargando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>Crear cuenta</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.linkContainer}
          onPress={() => router.replace("/login")}
          disabled={cargando}
        >
          <Text style={styles.linkText}>
            ¿Ya tienes cuenta? <Text style={styles.link}>Inicia sesión</Text>
          </Text>
        </TouchableOpacity>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#0B0B12",
  },
  content: {
    flexGrow: 1,
    padding: 25,
    paddingVertical: 45,
  },
  back: {
    marginBottom: 20,
  },
  logo: {
    alignItems: "center",
    marginBottom: 30,
  },
  appName: {
    color: "#A855F7",
    fontSize: 24,
    fontWeight: "bold",
    marginTop: 10,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "bold",
    marginBottom: 10,
  },
  description: {
    color: "#A1A1AA",
    fontSize: 14,
    lineHeight: 22,
    marginBottom: 28,
  },
  label: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 9,
  },
  input: {
    backgroundColor: "#1C1C29",
    color: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    fontSize: 15,
    marginBottom: 20,
  },
  error: {
    color: "#F87171",
    marginBottom: 15,
    fontSize: 14,
  },
  button: {
    backgroundColor: "#7C3AED",
    padding: 18,
    borderRadius: 12,
    alignItems: "center",
    marginTop: 10,
  },
  disabled: {
    opacity: 0.6,
  },
  buttonText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  linkContainer: {
    alignItems: "center",
    marginTop: 25,
  },
  linkText: {
    color: "#A1A1AA",
    fontSize: 14,
  },
  link: {
    color: "#A855F7",
    fontWeight: "bold",
  },
  successContainer: {
    flex: 1,
    backgroundColor: "#0B0B12",
    justifyContent: "center",
    alignItems: "center",
    padding: 30,
  },
});
