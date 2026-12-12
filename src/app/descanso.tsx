import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import {
    Alert,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    Vibration,
    View,
} from "react-native";
import Svg, { Circle } from "react-native-svg";

type Estado = "detenido" | "activo" | "pausado" | "finalizado";

const tiempos = [30, 60, 90, 120, 180];

function formatearTiempo(segundos: number) {
  const minutos = Math.floor(segundos / 60);
  const restantes = segundos % 60;

  return `${String(minutos).padStart(2, "0")}:${String(restantes).padStart(2, "0")}`;
}

export default function DescansoScreen() {
  const [duracion, setDuracion] = useState(60);
  const [restante, setRestante] = useState(60);
  const [estado, setEstado] = useState<Estado>("detenido");
  const [personalizado, setPersonalizado] = useState("");
  const [error, setError] = useState("");
  const [descansosCompletados, setDescansosCompletados] = useState(0);

  const fechaFinal = useRef(0);
  const tiempoRestante = useRef(60000);
  const notificado = useRef(false);

  useEffect(() => {
    if (estado !== "activo") return;

    const intervalo = setInterval(() => {
      const milisegundos = Math.max(0, fechaFinal.current - Date.now());

      tiempoRestante.current = milisegundos;

      setRestante(Math.ceil(milisegundos / 1000));

      if (milisegundos === 0 && !notificado.current) {
        notificado.current = true;

        clearInterval(intervalo);

        setEstado("finalizado");

        setDescansosCompletados((actual) => actual + 1);

        if (Platform.OS === "web") {
          window.alert(
            "Descanso terminado. Puedes continuar tu entrenamiento.",
          );
        } else {
          Vibration.vibrate();

          Alert.alert(
            "Descanso terminado",
            "Puedes continuar tu entrenamiento.",
          );
        }
      }
    }, 100);

    return () => clearInterval(intervalo);
  }, [estado]);

  function seleccionarTiempo(segundos: number) {
    if (estado === "activo") return;

    setDuracion(segundos);
    setRestante(segundos);
    setEstado("detenido");
    setError("");

    tiempoRestante.current = segundos * 1000;
    fechaFinal.current = 0;
    notificado.current = false;
  }

  function aplicarTiempo() {
    const valor = personalizado.trim();

    if (
      !/^\d+$/.test(valor) ||
      !Number.isSafeInteger(Number(valor)) ||
      Number(valor) < 1 ||
      Number(valor) > 3600
    ) {
      setError("Ingresa un tiempo entre 1 y 3600 segundos.");

      return;
    }

    seleccionarTiempo(Number(valor));
    setPersonalizado("");
  }

  function iniciarDescanso() {
    if (estado === "activo") return;

    if (estado === "finalizado" || tiempoRestante.current <= 0) {
      tiempoRestante.current = duracion * 1000;
      setRestante(duracion);
    }

    fechaFinal.current = Date.now() + tiempoRestante.current;

    notificado.current = false;

    setError("");
    setEstado("activo");
  }

  function pausarDescanso() {
    tiempoRestante.current = Math.max(0, fechaFinal.current - Date.now());

    setRestante(Math.ceil(tiempoRestante.current / 1000));

    setEstado("pausado");
  }

  function reiniciarDescanso() {
    fechaFinal.current = 0;
    tiempoRestante.current = duracion * 1000;
    notificado.current = false;

    setRestante(duracion);
    setEstado("detenido");
    setError("");
  }

  function volver() {
    if (estado === "activo" || estado === "pausado") {
      if (Platform.OS === "web") {
        if (window.confirm("¿Deseas salir y cancelar el descanso?")) {
          router.back();
        }
      } else {
        Alert.alert(
          "Descanso en curso",
          "¿Deseas salir y cancelar el descanso?",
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

      return;
    }

    router.back();
  }

  const radio = 105;
  const circunferencia = 2 * Math.PI * radio;

  const progreso = duracion > 0 ? restante / duracion : 0;

  const desplazamiento = circunferencia * (1 - progreso);

  const color =
    estado === "finalizado"
      ? "#4ADE80"
      : estado === "pausado"
        ? "#FBBF24"
        : "#A855F7";

  const textoEstado =
    estado === "activo"
      ? "Descanso en curso"
      : estado === "pausado"
        ? "Descanso pausado"
        : estado === "finalizado"
          ? "Descanso completado"
          : "Listo para iniciar";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
    >
      <TouchableOpacity style={styles.back} onPress={volver}>
        <Ionicons name="arrow-back" size={24} color="#FFFFFF" />

        <Text style={styles.backText}>Volver</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <Ionicons name="timer" size={48} color="#A855F7" />

        <Text style={styles.title}>Temporizador de descanso</Text>

        <Text style={styles.subtitle}>Controla tu descanso entre series</Text>
      </View>

      <View style={styles.timerCard}>
        <View style={styles.circleContainer}>
          <Svg width={250} height={250} viewBox="0 0 250 250">
            <Circle
              cx={125}
              cy={125}
              r={radio}
              stroke="#383849"
              strokeWidth={10}
              fill="none"
            />

            <Circle
              cx={125}
              cy={125}
              r={radio}
              stroke={color}
              strokeWidth={10}
              fill="none"
              strokeDasharray={`${circunferencia} ${circunferencia}`}
              strokeDashoffset={desplazamiento}
              strokeLinecap="round"
              rotation={-90}
              originX={125}
              originY={125}
            />
          </Svg>

          <View style={styles.timerContent}>
            {estado === "finalizado" && (
              <Ionicons name="checkmark-circle" size={35} color="#4ADE80" />
            )}

            <Text style={styles.timer}>{formatearTiempo(restante)}</Text>

            <Text style={styles.timerLabel}>Tiempo de descanso</Text>
          </View>
        </View>

        <View style={styles.statusRow}>
          <View style={[styles.statusDot, { backgroundColor: color }]} />

          <Text style={[styles.statusText, { color }]}>{textoEstado}</Text>
        </View>
      </View>

      <View style={styles.settingsCard}>
        <Text style={styles.sectionTitle}>Seleccionar duración</Text>

        <View style={styles.timesGrid}>
          {tiempos.map((tiempo) => (
            <TouchableOpacity
              key={tiempo}
              style={[
                styles.timeButton,
                duracion === tiempo && styles.timeSelected,
                estado === "activo" && styles.disabled,
              ]}
              onPress={() => seleccionarTiempo(tiempo)}
              disabled={estado === "activo"}
            >
              <Text
                style={[
                  styles.timeText,
                  duracion === tiempo && styles.timeTextSelected,
                ]}
              >
                {tiempo} s
              </Text>
            </TouchableOpacity>
          ))}
        </View>

        <Text style={styles.label}>Tiempo personalizado (segundos)</Text>

        <TextInput
          style={styles.input}
          value={personalizado}
          onChangeText={(valor) => {
            setPersonalizado(valor);
            setError("");
          }}
          keyboardType="number-pad"
          editable={estado !== "activo"}
          maxLength={4}
        />

        {error !== "" && <Text style={styles.error}>{error}</Text>}

        <TouchableOpacity
          style={[styles.applyButton, estado === "activo" && styles.disabled]}
          onPress={aplicarTiempo}
          disabled={estado === "activo"}
        >
          <Ionicons name="checkmark-outline" size={22} color="#A855F7" />

          <Text style={styles.applyText}>Aplicar tiempo</Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.primaryButton}
        onPress={estado === "activo" ? pausarDescanso : iniciarDescanso}
      >
        <Ionicons
          name={estado === "activo" ? "pause" : "play"}
          size={24}
          color="#FFFFFF"
        />

        <Text style={styles.primaryText}>
          {estado === "activo"
            ? "Pausar descanso"
            : estado === "pausado"
              ? "Continuar descanso"
              : estado === "finalizado"
                ? "Iniciar otro descanso"
                : "Iniciar descanso"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={styles.resetButton} onPress={reiniciarDescanso}>
        <Ionicons name="refresh-outline" size={23} color="#A855F7" />

        <Text style={styles.resetText}>Reiniciar</Text>
      </TouchableOpacity>

      <View style={styles.statsCard}>
        <View style={styles.statIcon}>
          <Ionicons name="checkmark-done" size={30} color="#A855F7" />
        </View>

        <View style={styles.statInfo}>
          <Text style={styles.statTitle}>Descansos completados</Text>

          <Text style={styles.statDescription}>Durante esta sesión</Text>
        </View>

        <Text style={styles.statValue}>{descansosCompletados}</Text>
      </View>

      <View style={styles.infoCard}>
        <Ionicons name="notifications-outline" size={27} color="#A855F7" />

        <View style={styles.infoContent}>
          <Text style={styles.infoTitle}>Alerta de descanso</Text>

          <Text style={styles.infoText}>
            {Platform.OS === "web"
              ? "Recibirás una alerta al finalizar el temporizador."
              : "Tu dispositivo vibrará y mostrará una alerta al finalizar."}
          </Text>
        </View>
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
    fontSize: 26,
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
  timerCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 22,
    padding: 20,
    alignItems: "center",
    marginBottom: 20,
  },
  circleContainer: {
    width: 250,
    height: 250,
    alignItems: "center",
    justifyContent: "center",
  },
  timerContent: {
    position: "absolute",
    alignItems: "center",
    justifyContent: "center",
  },
  timer: {
    color: "#FFFFFF",
    fontSize: 48,
    fontWeight: "bold",
    fontVariant: ["tabular-nums"],
  },
  timerLabel: {
    color: "#A1A1AA",
    fontSize: 12,
    marginTop: 8,
  },
  statusRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    marginTop: 10,
    marginBottom: 5,
  },
  statusDot: {
    width: 9,
    height: 9,
    borderRadius: 5,
  },
  statusText: {
    fontSize: 13,
    fontWeight: "600",
  },
  settingsCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 18,
    marginBottom: 20,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 18,
  },
  timesGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
    marginBottom: 25,
  },
  timeButton: {
    width: "30%",
    backgroundColor: "#101018",
    borderWidth: 1,
    borderColor: "#383849",
    borderRadius: 12,
    paddingVertical: 15,
    alignItems: "center",
  },
  timeSelected: {
    backgroundColor: "#7C3AED",
    borderColor: "#7C3AED",
  },
  timeText: {
    color: "#A1A1AA",
    fontSize: 16,
    fontWeight: "bold",
  },
  timeTextSelected: {
    color: "#FFFFFF",
  },
  label: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
    marginBottom: 10,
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
    marginBottom: 15,
  },
  applyButton: {
    borderWidth: 1,
    borderColor: "#7C3AED",
    borderRadius: 12,
    padding: 13,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
  },
  applyText: {
    color: "#A855F7",
    fontSize: 14,
    fontWeight: "bold",
  },
  primaryButton: {
    backgroundColor: "#7C3AED",
    borderRadius: 14,
    padding: 18,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginBottom: 14,
  },
  primaryText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "bold",
  },
  resetButton: {
    borderWidth: 1,
    borderColor: "#A855F7",
    borderRadius: 14,
    padding: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    marginBottom: 22,
  },
  resetText: {
    color: "#A855F7",
    fontSize: 15,
    fontWeight: "bold",
  },
  statsCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 16,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    marginBottom: 18,
  },
  statIcon: {
    width: 50,
    height: 50,
    backgroundColor: "#302044",
    borderRadius: 13,
    alignItems: "center",
    justifyContent: "center",
  },
  statInfo: {
    flex: 1,
  },
  statTitle: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "bold",
  },
  statDescription: {
    color: "#A1A1AA",
    fontSize: 12,
    marginTop: 5,
  },
  statValue: {
    color: "#A855F7",
    fontSize: 28,
    fontWeight: "bold",
  },
  infoCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 14,
    padding: 17,
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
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
    lineHeight: 18,
    marginTop: 5,
  },
  error: {
    color: "#F87171",
    fontSize: 13,
    marginBottom: 15,
  },
  disabled: {
    opacity: 0.5,
  },
});
