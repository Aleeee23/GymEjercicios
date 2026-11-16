import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";

export default function InicioScreen() {
  const { usuario, logout, actualizarPerfil } = useAuth();
  const [cerrando, setCerrando] = useState(false);
  const [actualizando, setActualizando] = useState(false);
  const [mensaje, setMensaje] = useState("");

  async function cerrarSesion() {
    setCerrando(true);
    setMensaje("");

    try {
      await logout();
    } catch (error) {
      setMensaje(
        error instanceof Error ? error.message : "No se pudo cerrar la sesión.",
      );
    } finally {
      setCerrando(false);
    }
  }

  async function consultarPerfil() {
    setActualizando(true);
    setMensaje("");

    try {
      await actualizarPerfil();
      setMensaje("Perfil actualizado desde el servidor.");
    } catch (error) {
      setMensaje(
        error instanceof Error
          ? error.message
          : "No se pudo consultar el perfil.",
      );
    } finally {
      setActualizando(false);
    }
  }

  function confirmarSalida() {
    if (Platform.OS === "web") {
      const confirmar = window.confirm("¿Deseas cerrar tu sesión?");

      if (confirmar) {
        void cerrarSesion();
      }
    } else {
      Alert.alert("Cerrar sesión", "¿Deseas salir de tu cuenta?", [
        {
          text: "Cancelar",
          style: "cancel",
        },
        {
          text: "Cerrar sesión",
          onPress: () => {
            void cerrarSesion();
          },
        },
      ]);
    }
  }

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" />

      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.header}>
          <View>
            <Text style={styles.logo}>Gym Ejercicios</Text>
            <Text style={styles.subtitle}>Tu entrenamiento, tu progreso</Text>
          </View>

          <Ionicons name="barbell" size={32} color="#A855F7" />
        </View>

        <Text style={styles.welcome}>
          ¡Bienvenido, {usuario?.nombre || "usuario"}!
        </Text>

        <Text style={styles.description}>
          Registra tus ejercicios, organiza tus rutinas y lleva el control de tu
          actividad física.
        </Text>

        <View style={styles.profileCard}>
          <Ionicons name="person-circle" size={45} color="#A855F7" />

          <View style={styles.profileInfo}>
            <Text style={styles.profileName}>{usuario?.nombre}</Text>
            <Text style={styles.profileEmail}>{usuario?.correo}</Text>
            <Text style={styles.profileStatus}>Sesión iniciada</Text>
          </View>
        </View>

        {mensaje ? <Text style={styles.message}>{mensaje}</Text> : null}

        <View style={styles.summaryCard}>
          <Ionicons name="fitness" size={42} color="#FFFFFF" />

          <View style={styles.summaryText}>
            <Text style={styles.summaryTitle}>Comienza tu entrenamiento</Text>

            <Text style={styles.summarySubtitle}>Cada ejercicio cuenta</Text>
          </View>
        </View>

        <Text style={styles.sectionTitle}>¿Qué deseas hacer?</Text>

        <View style={styles.grid}>
          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push("/registrar")}
          >
            <Ionicons name="add-circle" size={38} color="#A855F7" />
            <Text style={styles.cardTitle}>Registrar ejercicio</Text>
            <Text style={styles.cardDescription}>
              Agrega ejercicios a tu entrenamiento
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push("/cardio")}
          >
            <Ionicons name="walk" size={38} color="#A855F7" />
            <Text style={styles.cardTitle}>Cardio y pasos</Text>
            <Text style={styles.cardDescription}>
              Registra tu actividad física
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push("/progreso")}
          >
            <Ionicons name="stats-chart" size={38} color="#A855F7" />
            <Text style={styles.cardTitle}>Mi progreso</Text>
            <Text style={styles.cardDescription}>
              Consulta tus estadísticas
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.card}
            onPress={() => router.push("/registrar")}
          >
            <Ionicons name="barbell" size={38} color="#A855F7" />
            <Text style={styles.cardTitle}>Mis rutinas</Text>
            <Text style={styles.cardDescription}>
              Organiza tus entrenamientos
            </Text>
          </TouchableOpacity>
        </View>

        <TouchableOpacity
          style={styles.logoutButton}
          onPress={confirmarSalida}
          disabled={cerrando}
        >
          {cerrando ? (
            <ActivityIndicator color="#F87171" />
          ) : (
            <>
              <Ionicons name="log-out-outline" size={22} color="#F87171" />
              <Text style={styles.logoutText}>Cerrar sesión</Text>
            </>
          )}
        </TouchableOpacity>

        <View style={styles.footer}>
          <Text style={styles.footerText}>Gym Ejercicios</Text>
          <Text style={styles.footerSubtitle}>Supera tus límites cada día</Text>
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
    paddingTop: 55,
    paddingBottom: 40,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 35,
  },
  logo: {
    fontSize: 26,
    fontWeight: "bold",
    color: "#A855F7",
  },
  subtitle: {
    color: "#A1A1AA",
    fontSize: 13,
    marginTop: 5,
  },
  welcome: {
    color: "#FFFFFF",
    fontSize: 27,
    fontWeight: "bold",
    marginBottom: 12,
  },
  description: {
    color: "#A1A1AA",
    fontSize: 15,
    lineHeight: 23,
    marginBottom: 25,
  },
  profileCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 12,
  },
  profileInfo: {
    flex: 1,
    marginLeft: 14,
  },
  profileName: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
  },
  profileEmail: {
    color: "#A1A1AA",
    fontSize: 13,
    marginTop: 4,
  },
  profileStatus: {
    color: "#A855F7",
    fontSize: 12,
    marginTop: 7,
  },
  profileButton: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    padding: 14,
    borderWidth: 1,
    borderColor: "#7C3AED",
    borderRadius: 12,
    marginBottom: 15,
    gap: 8,
  },
  profileButtonText: {
    color: "#A855F7",
    fontSize: 13,
    fontWeight: "bold",
  },
  message: {
    color: "#A1A1AA",
    fontSize: 13,
    marginBottom: 15,
    textAlign: "center",
  },
  summaryCard: {
    backgroundColor: "#7C3AED",
    borderRadius: 18,
    padding: 22,
    flexDirection: "row",
    alignItems: "center",
    marginBottom: 35,
  },
  summaryText: {
    marginLeft: 18,
    flex: 1,
  },
  summaryTitle: {
    color: "#FFFFFF",
    fontSize: 17,
    fontWeight: "bold",
  },
  summarySubtitle: {
    color: "#E9D5FF",
    fontSize: 13,
    marginTop: 5,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 20,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  card: {
    width: "48%",
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 18,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
    minHeight: 170,
  },
  cardTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
    textAlign: "center",
    marginTop: 12,
  },
  cardDescription: {
    color: "#A1A1AA",
    fontSize: 12,
    textAlign: "center",
    marginTop: 8,
    lineHeight: 18,
  },
  logoutButton: {
    marginTop: 25,
    borderWidth: 1,
    borderColor: "#F87171",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 10,
  },
  logoutText: {
    color: "#F87171",
    fontSize: 16,
    fontWeight: "bold",
  },
  footer: {
    marginTop: 35,
    alignItems: "center",
  },
  footerText: {
    color: "#A855F7",
    fontSize: 16,
    fontWeight: "bold",
  },
  footerSubtitle: {
    color: "#71717A",
    fontSize: 12,
    marginTop: 5,
  },
});
