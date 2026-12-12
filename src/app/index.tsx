import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import { useAuth } from "../context/AuthContext";

const opciones = [
  {
    titulo: "Registrar ejercicio",
    descripcion: "Agrega tus entrenamientos",
    icono: "barbell",
    ruta: "/registrar",
  },
  {
    titulo: "Cardio y distancia",
    descripcion: "Registra tu actividad física",
    icono: "fitness",
    ruta: "/cardio",
  },
  {
    titulo: "Mi progreso",
    descripcion: "Consulta tus entrenamientos",
    icono: "stats-chart",
    ruta: "/progreso",
  },
  {
    titulo: "Calendario",
    descripcion: "Consulta tus días entrenados",
    icono: "calendar",
    ruta: "/calendario",
  },
  {
    titulo: "Gráficas de progreso",
    descripcion: "Visualiza tu evolución",
    icono: "analytics",
    ruta: "/graficas",
  },
  {
    titulo: "Temporizador de descanso",
    descripcion: "Controla el descanso entre series",
    icono: "timer",
    ruta: "/descanso",
  },
] as const;

export default function InicioScreen() {
  const { usuario, logout, actualizarPerfil } = useAuth();

  const [actualizando, setActualizando] = useState(false);

  const [cerrando, setCerrando] = useState(false);

  const [error, setError] = useState("");

  async function refrescarPerfil() {
    if (actualizando) return;

    setActualizando(true);
    setError("");

    try {
      await actualizarPerfil();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo actualizar el perfil.",
      );
    } finally {
      setActualizando(false);
    }
  }

  async function cerrarSesion() {
    if (cerrando) return;

    setCerrando(true);
    setError("");

    try {
      await logout();
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "No se pudo cerrar la sesión.",
      );
    } finally {
      setCerrando(false);
    }
  }

  function confirmarSalida() {
    if (Platform.OS === "web") {
      if (window.confirm("¿Deseas cerrar sesión?")) {
        void cerrarSesion();
      }
    } else {
      Alert.alert("Cerrar sesión", "¿Deseas cerrar sesión?", [
        {
          text: "Cancelar",
          style: "cancel",
        },
        {
          text: "Cerrar sesión",
          style: "destructive",
          onPress: () => void cerrarSesion(),
        },
      ]);
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.header}>
        <View style={styles.logo}>
          <Ionicons name="barbell" size={45} color="#FFFFFF" />
        </View>

        <Text style={styles.title}>Gym Ejercicios</Text>

        <Text style={styles.subtitle}>Tu entrenamiento, tu progreso</Text>
      </View>

      <View style={styles.profileCard}>
        <View style={styles.profileHeader}>
          <TouchableOpacity
            style={styles.avatarButton}
            onPress={() => router.push("/foto-perfil")}
            activeOpacity={0.8}
            accessibilityLabel="Cambiar fotografía de perfil"
          >
            <View style={styles.avatar}>
              {usuario?.foto_perfil ? (
                <Image
                  source={{
                    uri: usuario.foto_perfil,
                  }}
                  style={styles.avatarImage}
                  resizeMode="cover"
                />
              ) : (
                <Ionicons name="person" size={35} color="#A855F7" />
              )}
            </View>

            <View style={styles.cameraBadge}>
              <Ionicons name="camera" size={14} color="#FFFFFF" />
            </View>
          </TouchableOpacity>

          <View style={styles.profileInfo}>
            <Text style={styles.welcome}>Bienvenido</Text>

            <Text style={styles.userName}>{usuario?.nombre}</Text>

            <Text style={styles.email}>{usuario?.correo}</Text>
          </View>

          <TouchableOpacity
            style={styles.refreshButton}
            onPress={() => void refrescarPerfil()}
            disabled={actualizando}
          >
            {actualizando ? (
              <ActivityIndicator color="#A855F7" />
            ) : (
              <Ionicons name="refresh-outline" size={24} color="#A855F7" />
            )}
          </TouchableOpacity>
        </View>

        <View style={styles.sessionRow}>
          <View style={styles.sessionDot} />

          <Text style={styles.sessionText}>Sesión activa</Text>
        </View>

        <View style={styles.profileStats}>
          {[
            {
              icono: "calendar-outline" as const,
              titulo: "Edad",
              valor: usuario?.edad != null ? `${usuario.edad} años` : "—",
            },
            {
              icono: "resize-outline" as const,
              titulo: "Altura",
              valor: usuario?.altura != null ? `${usuario.altura} cm` : "—",
            },
            {
              icono: "scale-outline" as const,
              titulo: "Peso",
              valor: usuario?.peso != null ? `${usuario.peso} kg` : "—",
            },
          ].map((dato) => (
            <View key={dato.titulo} style={styles.profileStat}>
              <Ionicons name={dato.icono} size={23} color="#A855F7" />

              <Text style={styles.profileValue}>{dato.valor}</Text>

              <Text style={styles.profileLabel}>{dato.titulo}</Text>
            </View>
          ))}
        </View>

        <TouchableOpacity
          style={styles.editButton}
          onPress={() => router.push("/perfil")}
        >
          <Ionicons name="create-outline" size={22} color="#A855F7" />

          <Text style={styles.editText}>Editar perfil</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.photoButton}
          onPress={() => router.push("/foto-perfil")}
        >
          <Ionicons name="camera-outline" size={22} color="#A855F7" />

          <Text style={styles.editText}>
            {usuario?.foto_perfil ? "Cambiar fotografía" : "Agregar fotografía"}
          </Text>
        </TouchableOpacity>
      </View>

      {error !== "" && (
        <View style={styles.errorCard}>
          <Ionicons name="alert-circle-outline" size={23} color="#F87171" />

          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      <Text style={styles.sectionTitle}>Mi entrenamiento</Text>

      <View style={styles.menuGrid}>
        {opciones.map((opcion) => (
          <TouchableOpacity
            key={opcion.ruta}
            style={styles.menuCard}
            onPress={() => router.push(opcion.ruta)}
            activeOpacity={0.8}
          >
            <View style={styles.menuIcon}>
              <Ionicons name={opcion.icono} size={30} color="#A855F7" />
            </View>

            <Text style={styles.menuTitle}>{opcion.titulo}</Text>

            <Text style={styles.menuDescription}>{opcion.descripcion}</Text>

            <View style={styles.arrowRow}>
              <Ionicons name="arrow-forward" size={21} color="#A855F7" />
            </View>
          </TouchableOpacity>
        ))}
      </View>

      <TouchableOpacity
        style={styles.recordsCard}
        onPress={() => router.push("/records")}
        activeOpacity={0.8}
      >
        <View style={styles.recordsIcon}>
          <Ionicons name="trophy" size={35} color="#FBBF24" />
        </View>

        <View style={styles.recordsInfo}>
          <Text style={styles.recordsTitle}>Récords personales</Text>

          <Text style={styles.recordsDescription}>
            Consulta tus mejores marcas de fuerza y cardio.
          </Text>
        </View>

        <Ionicons name="chevron-forward" size={24} color="#FBBF24" />
      </TouchableOpacity>

      <View style={styles.syncCard}>
        <Ionicons name="cloud-outline" size={27} color="#A855F7" />

        <View style={styles.syncInfo}>
          <Text style={styles.syncTitle}>Almacenamiento en el servidor</Text>

          <Text style={styles.syncText}>
            Tu perfil y tus entrenamientos se guardan en tu cuenta.
          </Text>
        </View>
      </View>

      <TouchableOpacity
        style={[styles.logoutButton, cerrando && styles.disabled]}
        onPress={confirmarSalida}
        disabled={cerrando}
      >
        {cerrando ? (
          <ActivityIndicator color="#F87171" />
        ) : (
          <Ionicons name="log-out-outline" size={24} color="#F87171" />
        )}

        <Text style={styles.logoutText}>
          {cerrando ? "Cerrando sesión..." : "Cerrar sesión"}
        </Text>
      </TouchableOpacity>

      <Text style={styles.footer}>Gym Ejercicios</Text>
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
  header: {
    alignItems: "center",
    marginBottom: 30,
  },
  logo: {
    width: 85,
    height: 85,
    borderRadius: 25,
    backgroundColor: "#7C3AED",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 18,
  },
  title: {
    color: "#FFFFFF",
    fontSize: 32,
    fontWeight: "bold",
  },
  subtitle: {
    color: "#A1A1AA",
    fontSize: 15,
    marginTop: 8,
  },
  profileCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 20,
    padding: 18,
    marginBottom: 28,
  },
  profileHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  avatarButton: {
    width: 76,
    height: 76,
    position: "relative",
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: "#302044",
    borderWidth: 2,
    borderColor: "#A855F7",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  cameraBadge: {
    position: "absolute",
    bottom: 0,
    right: 0,
    width: 27,
    height: 27,
    borderRadius: 14,
    backgroundColor: "#7C3AED",
    borderWidth: 2,
    borderColor: "#1C1C29",
    alignItems: "center",
    justifyContent: "center",
  },
  profileInfo: {
    flex: 1,
  },
  welcome: {
    color: "#A1A1AA",
    fontSize: 12,
  },
  userName: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
    marginTop: 4,
  },
  email: {
    color: "#A1A1AA",
    fontSize: 12,
    marginTop: 5,
  },
  refreshButton: {
    padding: 10,
    backgroundColor: "#101018",
    borderRadius: 12,
  },
  sessionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 18,
    marginBottom: 20,
  },
  sessionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#4ADE80",
  },
  sessionText: {
    color: "#4ADE80",
    fontSize: 12,
  },
  profileStats: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 18,
  },
  profileStat: {
    flex: 1,
    backgroundColor: "#101018",
    borderRadius: 12,
    paddingVertical: 16,
    paddingHorizontal: 4,
    alignItems: "center",
  },
  profileValue: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
    marginTop: 9,
  },
  profileLabel: {
    color: "#A1A1AA",
    fontSize: 12,
    marginTop: 5,
  },
  editButton: {
    borderWidth: 1,
    borderColor: "#7C3AED",
    borderRadius: 12,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  photoButton: {
    borderWidth: 1,
    borderColor: "#7C3AED",
    borderRadius: 12,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    marginTop: 12,
  },
  editText: {
    color: "#A855F7",
    fontSize: 14,
    fontWeight: "bold",
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 22,
    fontWeight: "bold",
    marginBottom: 20,
  },
  menuGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
  },
  menuCard: {
    width: "48%",
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 17,
    marginBottom: 15,
    minHeight: 180,
  },
  menuIcon: {
    width: 52,
    height: 52,
    borderRadius: 14,
    backgroundColor: "#302044",
    alignItems: "center",
    justifyContent: "center",
    marginBottom: 15,
  },
  menuTitle: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  menuDescription: {
    color: "#A1A1AA",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 7,
    marginBottom: 12,
  },
  arrowRow: {
    alignItems: "flex-end",
    marginTop: "auto",
  },
  recordsCard: {
    backgroundColor: "#211D20",
    borderWidth: 1,
    borderColor: "#665024",
    borderRadius: 18,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    marginBottom: 15,
  },
  recordsIcon: {
    width: 65,
    height: 65,
    backgroundColor: "#352B19",
    borderRadius: 17,
    alignItems: "center",
    justifyContent: "center",
  },
  recordsInfo: {
    flex: 1,
  },
  recordsTitle: {
    color: "#FBBF24",
    fontSize: 17,
    fontWeight: "bold",
  },
  recordsDescription: {
    color: "#A1A1AA",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6,
  },
  syncCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 14,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginTop: 10,
    marginBottom: 25,
  },
  syncInfo: {
    flex: 1,
  },
  syncTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  syncText: {
    color: "#A1A1AA",
    fontSize: 12,
    marginTop: 5,
  },
  logoutButton: {
    borderWidth: 1,
    borderColor: "#F87171",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  logoutText: {
    color: "#F87171",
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
    marginBottom: 20,
  },
  errorText: {
    color: "#F87171",
    fontSize: 13,
    flex: 1,
  },
  disabled: {
    opacity: 0.6,
  },
  footer: {
    color: "#71717A",
    fontSize: 12,
    textAlign: "center",
    marginTop: 25,
  },
});
