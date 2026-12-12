import { Ionicons } from "@expo/vector-icons";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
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

export default function FotoPerfilScreen() {
  const { usuario, guardarFoto, eliminarFoto } = useAuth();

  const [fotoSeleccionada, setFotoSeleccionada] = useState<string | null>(null);

  const [procesando, setProcesando] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [eliminando, setEliminando] = useState(false);
  const [error, setError] = useState("");
  const [mensaje, setMensaje] = useState("");

  const fotoActual = fotoSeleccionada || usuario?.foto_perfil || null;

  const ocupado = procesando || guardando || eliminando;

  async function prepararImagen(imagen: ImagePicker.ImagePickerAsset) {
    const resultado = await ImageManipulator.manipulateAsync(
      imagen.uri,
      [
        {
          resize:
            imagen.width >= imagen.height ? { width: 500 } : { height: 500 },
        },
      ],
      {
        compress: 0.75,
        format: ImageManipulator.SaveFormat.JPEG,
        base64: true,
      },
    );

    if (!resultado.base64) {
      throw new Error("No se pudo procesar la fotografía.");
    }

    if (resultado.base64.length > Math.floor((1024 * 1024 * 4) / 3)) {
      throw new Error("La fotografía supera el tamaño permitido.");
    }

    setFotoSeleccionada(`data:image/jpeg;base64,${resultado.base64}`);

    setMensaje("");
  }

  async function tomarFotografia() {
    if (ocupado) return;

    setError("");
    setMensaje("");

    if (Platform.OS === "web") {
      setError(
        "Utiliza la galería en la versión web o abre la aplicación desde tu celular para utilizar la cámara.",
      );

      return;
    }

    setProcesando(true);

    try {
      const permiso = await ImagePicker.requestCameraPermissionsAsync();

      if (!permiso.granted) {
        throw new Error("Debes permitir el acceso a la cámara.");
      }

      const resultado = await ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
        cameraType: ImagePicker.CameraType.front,
      });

      if (!resultado.canceled && resultado.assets[0]) {
        await prepararImagen(resultado.assets[0]);
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo utilizar la cámara.",
      );
    } finally {
      setProcesando(false);
    }
  }

  async function seleccionarGaleria() {
    if (ocupado) return;

    setError("");
    setMensaje("");
    setProcesando(true);

    try {
      const resultado = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.8,
      });

      if (!resultado.canceled && resultado.assets[0]) {
        await prepararImagen(resultado.assets[0]);
      }
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo seleccionar la fotografía.",
      );
    } finally {
      setProcesando(false);
    }
  }

  async function guardarFotografia() {
    if (!fotoSeleccionada || ocupado) return;

    setGuardando(true);
    setError("");
    setMensaje("");

    try {
      await guardarFoto(fotoSeleccionada);

      setFotoSeleccionada(null);

      setMensaje("Fotografía guardada correctamente.");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo guardar la fotografía.",
      );
    } finally {
      setGuardando(false);
    }
  }

  async function borrarFotografia() {
    if (ocupado) return;

    setEliminando(true);
    setError("");
    setMensaje("");

    try {
      await eliminarFoto();

      setFotoSeleccionada(null);

      setMensaje("Fotografía eliminada correctamente.");
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : "No se pudo eliminar la fotografía.",
      );
    } finally {
      setEliminando(false);
    }
  }

  function confirmarEliminacion() {
    if (!usuario?.foto_perfil || ocupado) return;

    if (Platform.OS === "web") {
      if (window.confirm("¿Deseas eliminar tu fotografía de perfil?")) {
        void borrarFotografia();
      }
    } else {
      Alert.alert(
        "Eliminar fotografía",
        "¿Deseas eliminar tu fotografía de perfil?",
        [
          {
            text: "Cancelar",
            style: "cancel",
          },
          {
            text: "Eliminar",
            style: "destructive",
            onPress: () => void borrarFotografia(),
          },
        ],
      );
    }
  }

  function cancelarCambios() {
    setFotoSeleccionada(null);
    setError("");
    setMensaje("");
  }

  function volver() {
    if (ocupado) return;

    if (!fotoSeleccionada) {
      router.back();
      return;
    }

    if (Platform.OS === "web") {
      if (window.confirm("¿Deseas salir sin guardar la fotografía?")) {
        router.back();
      }
    } else {
      Alert.alert(
        "Cambios sin guardar",
        "¿Deseas salir sin guardar la fotografía?",
        [
          {
            text: "Cancelar",
            style: "cancel",
          },
          {
            text: "Salir",
            style: "destructive",
            onPress: () => router.back(),
          },
        ],
      );
    }
  }

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity style={styles.back} onPress={volver} disabled={ocupado}>
        <Ionicons name="arrow-back" size={24} color="#FFFFFF" />

        <Text style={styles.backText}>Volver</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <Ionicons name="camera" size={48} color="#A855F7" />

        <Text style={styles.title}>Fotografía de perfil</Text>

        <Text style={styles.subtitle}>Personaliza tu cuenta</Text>
      </View>

      <View style={styles.profileCard}>
        <View style={styles.avatarContainer}>
          {fotoActual ? (
            <Image
              source={{ uri: fotoActual }}
              style={styles.avatarImage}
              resizeMode="cover"
            />
          ) : (
            <Ionicons name="person" size={85} color="#A855F7" />
          )}
        </View>

        <Text style={styles.userName}>{usuario?.nombre}</Text>

        <Text style={styles.email}>{usuario?.correo}</Text>

        <View style={styles.statusRow}>
          <View
            style={[
              styles.statusDot,
              {
                backgroundColor: fotoSeleccionada
                  ? "#FBBF24"
                  : usuario?.foto_perfil
                    ? "#4ADE80"
                    : "#71717A",
              },
            ]}
          />

          <Text style={styles.statusText}>
            {fotoSeleccionada
              ? "Fotografía pendiente de guardar"
              : usuario?.foto_perfil
                ? "Fotografía guardada"
                : "Sin fotografía de perfil"}
          </Text>
        </View>
      </View>

      <Text style={styles.sectionTitle}>Seleccionar fotografía</Text>

      <TouchableOpacity
        style={[styles.optionCard, ocupado && styles.disabled]}
        onPress={() => void tomarFotografia()}
        disabled={ocupado}
      >
        <View style={styles.optionIcon}>
          <Ionicons name="camera-outline" size={30} color="#A855F7" />
        </View>

        <View style={styles.optionInfo}>
          <Text style={styles.optionTitle}>Tomar fotografía</Text>

          <Text style={styles.optionDescription}>
            Utiliza la cámara del dispositivo
          </Text>
        </View>

        <Ionicons name="chevron-forward" size={22} color="#A855F7" />
      </TouchableOpacity>

      <TouchableOpacity
        style={[styles.optionCard, ocupado && styles.disabled]}
        onPress={() => void seleccionarGaleria()}
        disabled={ocupado}
      >
        <View style={styles.optionIcon}>
          <Ionicons name="images-outline" size={30} color="#A855F7" />
        </View>

        <View style={styles.optionInfo}>
          <Text style={styles.optionTitle}>Seleccionar de la galería</Text>

          <Text style={styles.optionDescription}>
            Elige una imagen de tu dispositivo
          </Text>
        </View>

        <Ionicons name="chevron-forward" size={22} color="#A855F7" />
      </TouchableOpacity>

      {procesando && (
        <View style={styles.loadingCard}>
          <ActivityIndicator color="#A855F7" />

          <Text style={styles.loadingText}>Procesando fotografía...</Text>
        </View>
      )}

      {error !== "" && (
        <View style={styles.errorCard}>
          <Ionicons name="alert-circle-outline" size={23} color="#F87171" />

          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}

      {mensaje !== "" && (
        <View style={styles.successCard}>
          <Ionicons name="checkmark-circle-outline" size={23} color="#4ADE80" />

          <Text style={styles.successText}>{mensaje}</Text>
        </View>
      )}

      <TouchableOpacity
        style={[
          styles.saveButton,
          (!fotoSeleccionada || ocupado) && styles.disabled,
        ]}
        onPress={() => void guardarFotografia()}
        disabled={!fotoSeleccionada || ocupado}
      >
        {guardando ? (
          <ActivityIndicator color="#FFFFFF" />
        ) : (
          <Ionicons name="save-outline" size={24} color="#FFFFFF" />
        )}

        <Text style={styles.saveText}>
          {guardando ? "Guardando fotografía..." : "Guardar fotografía"}
        </Text>
      </TouchableOpacity>

      {fotoSeleccionada && (
        <TouchableOpacity
          style={[styles.cancelButton, ocupado && styles.disabled]}
          onPress={cancelarCambios}
          disabled={ocupado}
        >
          <Ionicons name="close-circle-outline" size={23} color="#A1A1AA" />

          <Text style={styles.cancelText}>Cancelar cambios</Text>
        </TouchableOpacity>
      )}

      {usuario?.foto_perfil && (
        <TouchableOpacity
          style={[styles.deleteButton, ocupado && styles.disabled]}
          onPress={confirmarEliminacion}
          disabled={ocupado}
        >
          {eliminando ? (
            <ActivityIndicator color="#F87171" />
          ) : (
            <Ionicons name="trash-outline" size={23} color="#F87171" />
          )}

          <Text style={styles.deleteText}>
            {eliminando ? "Eliminando fotografía..." : "Eliminar fotografía"}
          </Text>
        </TouchableOpacity>
      )}

      <View style={styles.infoCard}>
        <Ionicons name="cloud-outline" size={30} color="#A855F7" />

        <View style={styles.infoContent}>
          <Text style={styles.infoTitle}>Sincronización con el servidor</Text>

          <Text style={styles.infoText}>
            Tu fotografía se guarda en tu cuenta y estará disponible cuando
            inicies sesión desde otro dispositivo conectado al servidor.
          </Text>
        </View>
      </View>

      <View style={styles.privacyCard}>
        <Ionicons name="lock-closed-outline" size={21} color="#A855F7" />

        <Text style={styles.privacyText}>
          Solamente puedes modificar la fotografía de tu propia cuenta.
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
    fontSize: 28,
    fontWeight: "bold",
    marginTop: 15,
    textAlign: "center",
  },
  subtitle: {
    color: "#A1A1AA",
    fontSize: 14,
    marginTop: 8,
  },
  profileCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 22,
    padding: 25,
    alignItems: "center",
    marginBottom: 30,
  },
  avatarContainer: {
    width: 160,
    height: 160,
    borderRadius: 80,
    borderWidth: 3,
    borderColor: "#A855F7",
    backgroundColor: "#302044",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
    marginBottom: 20,
  },
  avatarImage: {
    width: "100%",
    height: "100%",
  },
  userName: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "bold",
    textAlign: "center",
  },
  email: {
    color: "#A1A1AA",
    fontSize: 13,
    marginTop: 7,
    textAlign: "center",
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 7,
    marginTop: 18,
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  statusText: {
    color: "#A1A1AA",
    fontSize: 12,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 19,
    fontWeight: "bold",
    marginBottom: 18,
  },
  optionCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 16,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    marginBottom: 15,
    borderWidth: 1,
    borderColor: "#383849",
  },
  optionIcon: {
    width: 55,
    height: 55,
    borderRadius: 14,
    backgroundColor: "#302044",
    alignItems: "center",
    justifyContent: "center",
  },
  optionInfo: {
    flex: 1,
  },
  optionTitle: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
  },
  optionDescription: {
    color: "#A1A1AA",
    fontSize: 12,
    lineHeight: 18,
    marginTop: 6,
  },
  saveButton: {
    backgroundColor: "#7C3AED",
    borderRadius: 14,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginTop: 10,
    marginBottom: 15,
  },
  saveText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: "#71717A",
    borderRadius: 14,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    marginBottom: 15,
  },
  cancelText: {
    color: "#A1A1AA",
    fontSize: 14,
    fontWeight: "bold",
  },
  deleteButton: {
    borderWidth: 1,
    borderColor: "#F87171",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    marginBottom: 20,
  },
  deleteText: {
    color: "#F87171",
    fontSize: 14,
    fontWeight: "bold",
  },
  infoCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 16,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    gap: 13,
    marginTop: 10,
  },
  infoContent: {
    flex: 1,
  },
  infoTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  infoText: {
    color: "#A1A1AA",
    fontSize: 12,
    lineHeight: 19,
    marginTop: 6,
  },
  privacyCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    padding: 15,
    marginTop: 10,
  },
  privacyText: {
    flex: 1,
    color: "#A1A1AA",
    fontSize: 12,
    lineHeight: 18,
  },
  loadingCard: {
    backgroundColor: "#1C1C29",
    padding: 15,
    borderRadius: 12,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginBottom: 15,
  },
  loadingText: {
    color: "#A855F7",
    fontSize: 13,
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
  successCard: {
    backgroundColor: "#163326",
    borderRadius: 12,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 15,
  },
  successText: {
    color: "#4ADE80",
    fontSize: 13,
    flex: 1,
  },
  disabled: {
    opacity: 0.5,
  },
});
