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
import { useAuth } from "../context/AuthContext";

export default function LoginScreen() {
  const { login } = useAuth();

  const [correo, setCorreo] = useState("");
  const [password, setPassword] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState("");

  async function ingresar() {
    setError("");

    if (!correo.trim() || !password) {
      setError("Completa todos los campos.");
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim())) {
      setError("Ingresa un correo válido.");
      return;
    }

    setCargando(true);

    try {
      await login(correo.trim(), password);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo iniciar sesión.");
    } finally {
      setCargando(false);
    }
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
        <View style={styles.logo}>
          <Ionicons name="barbell" size={48} color="#A855F7" />
          <Text style={styles.appName}>Gym Ejercicios</Text>
          <Text style={styles.subtitle}>Tu entrenamiento, tu progreso</Text>
        </View>

        <Text style={styles.title}>Iniciar sesión</Text>
        <Text style={styles.description}>
          Ingresa tus datos para continuar.
        </Text>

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
        <View style={styles.passwordContainer}>
          <TextInput
            style={styles.passwordInput}
            placeholderTextColor="#71717A"
            secureTextEntry={!mostrarPassword}
            value={password}
            onChangeText={setPassword}
            editable={!cargando}
          />
          <TouchableOpacity
            onPress={() => setMostrarPassword(!mostrarPassword)}
          >
            <Ionicons
              name={mostrarPassword ? "eye-off" : "eye"}
              size={22}
              color="#A1A1AA"
            />
          </TouchableOpacity>
        </View>

        {error ? <Text style={styles.error}>{error}</Text> : null}

        <TouchableOpacity
          style={[styles.button, cargando && styles.disabled]}
          onPress={ingresar}
          disabled={cargando}
        >
          {cargando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Text style={styles.buttonText}>Iniciar sesión</Text>
          )}
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.linkContainer}
          onPress={() => router.push("/registro-usuario")}
          disabled={cargando}
        >
          <Text style={styles.linkText}>
            ¿No tienes cuenta? <Text style={styles.link}>Regístrate</Text>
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
    justifyContent: "center",
    padding: 25,
    paddingVertical: 50,
  },
  logo: {
    alignItems: "center",
    marginBottom: 45,
  },
  appName: {
    color: "#A855F7",
    fontSize: 28,
    fontWeight: "bold",
    marginTop: 15,
  },
  subtitle: {
    color: "#A1A1AA",
    fontSize: 14,
    marginTop: 8,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "bold",
  },
  description: {
    color: "#A1A1AA",
    fontSize: 15,
    marginTop: 8,
    marginBottom: 30,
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
    marginBottom: 20,
    fontSize: 15,
  },
  passwordContainer: {
    backgroundColor: "#1C1C29",
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 16,
    marginBottom: 15,
  },
  passwordInput: {
    flex: 1,
    color: "#FFFFFF",
    paddingVertical: 16,
    fontSize: 15,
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
    marginTop: 28,
  },
  linkText: {
    color: "#A1A1AA",
    fontSize: 14,
  },
  link: {
    color: "#A855F7",
    fontWeight: "bold",
  },
});
