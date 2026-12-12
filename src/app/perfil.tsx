import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
    ActivityIndicator,
    Alert,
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

export default function PerfilScreen() {
  const { usuario, guardarPerfil } = useAuth();

  const [nombre, setNombre] = useState(usuario?.nombre ?? "");
  const [correo, setCorreo] = useState(usuario?.correo ?? "");
  const [edad, setEdad] = useState(usuario?.edad?.toString() ?? "");
  const [altura, setAltura] = useState(usuario?.altura?.toString() ?? "");
  const [peso, setPeso] = useState(usuario?.peso?.toString() ?? "");

  const [passwordActual, setPasswordActual] = useState("");
  const [mostrarPassword, setMostrarPassword] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState("");

  const correoModificado =
    correo.trim().toLowerCase() !== usuario?.correo?.toLowerCase();

  const convertirNumero = (valor: string) => {
    if (!valor.trim()) return null;

    return Number(valor.trim().replace(",", "."));
  };

  async function guardarCambios() {
    if (guardando) return;

    setError("");

    if (!nombre.trim()) {
      setError("Ingresa tu nombre.");
      return;
    }

    if (nombre.trim().length > 100) {
      setError("El nombre es demasiado largo.");
      return;
    }

    if (
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo.trim()) ||
      correo.trim().length > 254
    ) {
      setError("Ingresa un correo válido.");
      return;
    }

    const edadNumero = convertirNumero(edad);
    const alturaNumero = convertirNumero(altura);
    const pesoNumero = convertirNumero(peso);

    if (
      edadNumero !== null &&
      (!Number.isInteger(edadNumero) || edadNumero < 1 || edadNumero > 120)
    ) {
      setError("Ingresa una edad válida.");
      return;
    }

    if (
      alturaNumero !== null &&
      (!Number.isFinite(alturaNumero) ||
        alturaNumero < 30 ||
        alturaNumero > 300)
    ) {
      setError("Ingresa una altura válida.");
      return;
    }

    if (
      pesoNumero !== null &&
      (!Number.isFinite(pesoNumero) || pesoNumero < 1 || pesoNumero > 700)
    ) {
      setError("Ingresa un peso válido.");
      return;
    }

    if (correoModificado && !passwordActual) {
      setError("Ingresa tu contraseña actual.");
      return;
    }

    try {
      setGuardando(true);

      await guardarPerfil({
        nombre: nombre.trim(),
        correo: correo.trim().toLowerCase(),
        edad: edadNumero,
        altura: alturaNumero,
        peso: pesoNumero,
        passwordActual: correoModificado ? passwordActual : undefined,
      });

      setPasswordActual("");

      if (Platform.OS === "web") {
        window.alert("Perfil actualizado correctamente.");
      } else {
        Alert.alert(
          "Perfil actualizado",
          "Tus cambios se guardaron correctamente.",
        );
      }

      router.replace("/");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el perfil.",
      );
    } finally {
      setGuardando(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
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
          <View style={styles.avatar}>
            <Ionicons name="person" size={55} color="#A855F7" />
          </View>

          <Text style={styles.title}>Mi perfil</Text>

          <Text style={styles.subtitle}>
            Administra tu información personal
          </Text>
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Datos personales</Text>

          <Text style={styles.label}>Nombre completo</Text>

          <TextInput
            style={styles.input}
            value={nombre}
            onChangeText={setNombre}
            editable={!guardando}
            maxLength={100}
          />

          <Text style={styles.label}>Correo electrónico</Text>

          <TextInput
            style={styles.input}
            value={correo}
            onChangeText={setCorreo}
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            editable={!guardando}
            maxLength={254}
          />

          {correoModificado && (
            <>
              <Text style={styles.label}>Contraseña actual</Text>

              <View style={styles.passwordContainer}>
                <TextInput
                  style={styles.passwordInput}
                  value={passwordActual}
                  onChangeText={setPasswordActual}
                  secureTextEntry={!mostrarPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  editable={!guardando}
                />

                <TouchableOpacity
                  onPress={() => setMostrarPassword(!mostrarPassword)}
                >
                  <Ionicons
                    name={mostrarPassword ? "eye-off-outline" : "eye-outline"}
                    size={23}
                    color="#A855F7"
                  />
                </TouchableOpacity>
              </View>

              <Text style={styles.help}>
                Confirma tu contraseña para cambiar el correo.
              </Text>
            </>
          )}
        </View>

        <View style={styles.card}>
          <Text style={styles.sectionTitle}>Información física</Text>

          <Text style={styles.label}>Edad</Text>

          <TextInput
            style={styles.input}
            value={edad}
            onChangeText={setEdad}
            keyboardType="number-pad"
            editable={!guardando}
            maxLength={3}
          />

          <Text style={styles.label}>Altura (cm)</Text>

          <TextInput
            style={styles.input}
            value={altura}
            onChangeText={setAltura}
            keyboardType="decimal-pad"
            editable={!guardando}
            maxLength={6}
          />

          <Text style={styles.label}>Peso (kg)</Text>

          <TextInput
            style={styles.input}
            value={peso}
            onChangeText={setPeso}
            keyboardType="decimal-pad"
            editable={!guardando}
            maxLength={6}
          />

          <Text style={styles.help}>Estos datos son opcionales.</Text>
        </View>

        {error ? (
          <View style={styles.errorCard}>
            <Ionicons name="alert-circle-outline" size={23} color="#F87171" />

            <Text style={styles.errorText}>{error}</Text>
          </View>
        ) : null}

        <TouchableOpacity
          style={[styles.saveButton, guardando && styles.disabled]}
          onPress={guardarCambios}
          disabled={guardando}
        >
          {guardando ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <Ionicons name="save-outline" size={23} color="#FFFFFF" />
          )}

          <Text style={styles.saveText}>
            {guardando ? "Guardando..." : "Guardar cambios"}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.cancelButton}
          onPress={() => router.back()}
          disabled={guardando}
        >
          <Text style={styles.cancelText}>Cancelar</Text>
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
    padding: 20,
    paddingTop: 50,
    paddingBottom: 45,
    width: "100%",
    maxWidth: 650,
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
  avatar: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: "#1C1C29",
    borderWidth: 2,
    borderColor: "#7C3AED",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 18,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 28,
    fontWeight: "bold",
  },
  subtitle: {
    color: "#A1A1AA",
    fontSize: 14,
    marginTop: 8,
  },
  card: {
    backgroundColor: "#1C1C29",
    padding: 20,
    borderRadius: 18,
    marginBottom: 20,
  },
  sectionTitle: {
    color: "#A855F7",
    fontSize: 19,
    fontWeight: "bold",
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
  passwordContainer: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#101018",
    borderWidth: 1,
    borderColor: "#383849",
    borderRadius: 12,
    paddingHorizontal: 14,
    marginBottom: 10,
  },
  passwordInput: {
    flex: 1,
    color: "#FFFFFF",
    fontSize: 16,
    minHeight: 50,
  },
  help: {
    color: "#A1A1AA",
    fontSize: 12,
    lineHeight: 18,
  },
  errorCard: {
    backgroundColor: "#3B1D26",
    borderRadius: 12,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 15,
  },
  errorText: {
    color: "#F87171",
    fontSize: 13,
    flex: 1,
  },
  saveButton: {
    backgroundColor: "#7C3AED",
    borderRadius: 14,
    padding: 18,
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
  cancelButton: {
    borderWidth: 1,
    borderColor: "#383849",
    borderRadius: 14,
    padding: 16,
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
