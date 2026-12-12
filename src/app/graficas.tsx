import { Ionicons } from "@expo/vector-icons";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Svg, {
    Circle,
    Line,
    Polygon,
    Polyline,
    Text as SvgText,
} from "react-native-svg";
import { useAuth } from "../context/AuthContext";
import { Ejercicio, obtenerEjercicios } from "../services/api";

type Metrica = "peso" | "series" | "repeticiones";

const metricas: {
  id: Metrica;
  nombre: string;
}[] = [
  { id: "peso", nombre: "Peso" },
  { id: "series", nombre: "Series" },
  { id: "repeticiones", nombre: "Repeticiones" },
];

function claveEjercicio(ejercicio: Ejercicio) {
  return `${ejercicio.grupo.trim().toLowerCase()}|${ejercicio.nombre.trim().toLowerCase()}`;
}

function formatearFecha(fecha: string) {
  return new Date(fecha).toLocaleDateString("es-MX", {
    day: "2-digit",
    month: "2-digit",
  });
}

function formatearNumero(numero: number) {
  return Number(numero.toFixed(2)).toLocaleString("es-MX");
}

export default function GraficasScreen() {
  const { token } = useAuth();

  const [ejercicios, setEjercicios] = useState<Ejercicio[]>([]);
  const [seleccionado, setSeleccionado] = useState("");
  const [mostrarSelector, setMostrarSelector] = useState(false);
  const [metrica, setMetrica] = useState<Metrica>("peso");
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState("");

  const cargarEjercicios = useCallback(async () => {
    setCargando(true);
    setError("");

    try {
      if (!token) {
        throw new Error("No hay una sesión activa.");
      }

      const respuesta = await obtenerEjercicios(token);

      setEjercicios(respuesta.ejercicios);

      setSeleccionado((actual) => {
        const existe = respuesta.ejercicios.some(
          (ejercicio) => claveEjercicio(ejercicio) === actual,
        );

        if (existe) return actual;

        return respuesta.ejercicios.length > 0
          ? claveEjercicio(respuesta.ejercicios[0])
          : "";
      });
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

  const opciones = useMemo(() => {
    const unicos = new Map<
      string,
      {
        id: string;
        nombre: string;
        grupo: string;
      }
    >();

    ejercicios.forEach((ejercicio) => {
      const id = claveEjercicio(ejercicio);

      if (!unicos.has(id)) {
        unicos.set(id, {
          id,
          nombre: ejercicio.nombre,
          grupo: ejercicio.grupo,
        });
      }
    });

    return Array.from(unicos.values()).sort((a, b) =>
      a.nombre.localeCompare(b.nombre),
    );
  }, [ejercicios]);

  const opcionActual = opciones.find((opcion) => opcion.id === seleccionado);

  const historial = useMemo(() => {
    return ejercicios
      .filter((ejercicio) => claveEjercicio(ejercicio) === seleccionado)
      .sort(
        (a, b) => new Date(a.fecha).getTime() - new Date(b.fecha).getTime(),
      );
  }, [ejercicios, seleccionado]);

  const pesoMaximo = historial.reduce(
    (maximo, ejercicio) => Math.max(maximo, Number(ejercicio.peso)),
    0,
  );

  const pesoPromedio =
    historial.length > 0
      ? historial.reduce(
          (total, ejercicio) => total + Number(ejercicio.peso),
          0,
        ) / historial.length
      : 0;

  const totalSeries = historial.reduce(
    (total, ejercicio) => total + Number(ejercicio.series),
    0,
  );

  const totalRepeticiones = historial.reduce(
    (total, ejercicio) =>
      total + Number(ejercicio.series) * Number(ejercicio.repeticiones),
    0,
  );

  const datosGrafica = useMemo(() => {
    return historial.slice(-10).map((ejercicio) => ({
      id: ejercicio.id,
      fecha: formatearFecha(ejercicio.fecha),
      valor:
        metrica === "peso"
          ? Number(ejercicio.peso)
          : metrica === "series"
            ? Number(ejercicio.series)
            : Number(ejercicio.series) * Number(ejercicio.repeticiones),
    }));
  }, [historial, metrica]);

  const ancho = 340;
  const alto = 230;
  const margenIzquierdo = 48;
  const margenDerecho = 18;
  const margenSuperior = 25;
  const margenInferior = 42;

  const anchoUtil = ancho - margenIzquierdo - margenDerecho;

  const altoUtil = alto - margenSuperior - margenInferior;

  const base = margenSuperior + altoUtil;

  const maximo = Math.max(0, ...datosGrafica.map((dato) => dato.valor));

  const escalaMaxima = Math.max(4, Math.ceil(maximo / 4) * 4);

  const puntos = datosGrafica.map((dato, indice) => {
    const x =
      datosGrafica.length === 1
        ? margenIzquierdo + anchoUtil / 2
        : margenIzquierdo + (indice / (datosGrafica.length - 1)) * anchoUtil;

    const y = base - (dato.valor / escalaMaxima) * altoUtil;

    return {
      ...dato,
      x,
      y,
    };
  });

  const linea = puntos.map((punto) => `${punto.x},${punto.y}`).join(" ");

  const area =
    puntos.length > 1
      ? `${puntos[0].x},${base} ${linea} ${puntos[puntos.length - 1].x},${base}`
      : "";

  const tituloGrafica =
    metrica === "peso"
      ? "Evolución del peso (kg)"
      : metrica === "series"
        ? "Series realizadas"
        : "Repeticiones realizadas";

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <TouchableOpacity style={styles.back} onPress={() => router.back()}>
        <Ionicons name="arrow-back" size={24} color="#FFFFFF" />

        <Text style={styles.backText}>Volver</Text>
      </TouchableOpacity>

      <View style={styles.header}>
        <Ionicons name="analytics" size={48} color="#A855F7" />

        <Text style={styles.title}>Gráficas de progreso</Text>

        <Text style={styles.subtitle}>
          Consulta tu evolución de entrenamiento
        </Text>
      </View>

      <TouchableOpacity
        style={styles.refreshButton}
        onPress={() => void cargarEjercicios()}
        disabled={cargando}
      >
        <Ionicons name="refresh-outline" size={22} color="#A855F7" />

        <Text style={styles.refreshText}>Actualizar resultados</Text>
      </TouchableOpacity>

      {cargando ? (
        <View style={styles.emptyCard}>
          <ActivityIndicator size="large" color="#A855F7" />

          <Text style={styles.emptyText}>Cargando resultados...</Text>
        </View>
      ) : error !== "" ? (
        <View style={styles.emptyCard}>
          <Ionicons name="alert-circle-outline" size={45} color="#F87171" />

          <Text style={styles.errorText}>{error}</Text>
        </View>
      ) : ejercicios.length === 0 ? (
        <View style={styles.emptyCard}>
          <Ionicons name="analytics-outline" size={55} color="#A855F7" />

          <Text style={styles.emptyTitle}>No hay ejercicios registrados</Text>

          <Text style={styles.emptyText}>
            Registra ejercicios para consultar tu progreso.
          </Text>

          <TouchableOpacity
            style={styles.primaryButton}
            onPress={() => router.push("/registrar")}
          >
            <Text style={styles.primaryText}>Registrar ejercicio</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <View style={styles.selectorCard}>
            <Text style={styles.label}>Seleccionar ejercicio</Text>

            <TouchableOpacity
              style={styles.selector}
              onPress={() => setMostrarSelector(!mostrarSelector)}
            >
              <View style={styles.selectorInfo}>
                <Text style={styles.selectorText}>{opcionActual?.nombre}</Text>

                <Text style={styles.groupText}>{opcionActual?.grupo}</Text>
              </View>

              <Ionicons
                name={mostrarSelector ? "chevron-up" : "chevron-down"}
                size={23}
                color="#A855F7"
              />
            </TouchableOpacity>

            {mostrarSelector && (
              <View style={styles.options}>
                {opciones.map((opcion) => (
                  <TouchableOpacity
                    key={opcion.id}
                    style={[
                      styles.option,
                      seleccionado === opcion.id && styles.optionSelected,
                    ]}
                    onPress={() => {
                      setSeleccionado(opcion.id);
                      setMostrarSelector(false);
                    }}
                  >
                    <View style={styles.selectorInfo}>
                      <Text style={styles.optionText}>{opcion.nombre}</Text>

                      <Text style={styles.groupText}>{opcion.grupo}</Text>
                    </View>

                    {seleccionado === opcion.id && (
                      <Ionicons
                        name="checkmark-circle"
                        size={22}
                        color="#A855F7"
                      />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

          <View style={styles.statsGrid}>
            {[
              {
                icon: "trophy-outline" as const,
                valor: `${formatearNumero(pesoMaximo)} kg`,
                titulo: "Peso máximo",
              },
              {
                icon: "barbell-outline" as const,
                valor: `${formatearNumero(pesoPromedio)} kg`,
                titulo: "Peso promedio",
              },
              {
                icon: "layers-outline" as const,
                valor: formatearNumero(totalSeries),
                titulo: "Series",
              },
              {
                icon: "repeat-outline" as const,
                valor: formatearNumero(totalRepeticiones),
                titulo: "Repeticiones",
              },
            ].map((dato) => (
              <View key={dato.titulo} style={styles.statCard}>
                <Ionicons name={dato.icon} size={28} color="#A855F7" />

                <Text style={styles.statValue}>{dato.valor}</Text>

                <Text style={styles.statLabel}>{dato.titulo}</Text>
              </View>
            ))}
          </View>

          <View style={styles.tabs}>
            {metricas.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={[styles.tab, metrica === item.id && styles.tabActive]}
                onPress={() => setMetrica(item.id)}
              >
                <Text
                  style={[
                    styles.tabText,
                    metrica === item.id && styles.tabTextActive,
                  ]}
                >
                  {item.nombre}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          <View style={styles.chartCard}>
            <Text style={styles.sectionTitle}>{tituloGrafica}</Text>

            <Svg width="100%" height={240} viewBox={`0 0 ${ancho} ${alto}`}>
              {Array.from({ length: 5 }, (_, indice) => {
                const valor = escalaMaxima - (escalaMaxima / 4) * indice;

                const y = margenSuperior + (altoUtil / 4) * indice;

                return (
                  <Svg key={`linea-${indice}`} width={ancho} height={alto}>
                    <Line
                      x1={margenIzquierdo}
                      y1={y}
                      x2={ancho - margenDerecho}
                      y2={y}
                      stroke="#383849"
                      strokeWidth={1}
                      strokeDasharray="4 4"
                    />

                    <SvgText
                      x={margenIzquierdo - 9}
                      y={y + 4}
                      fill="#A1A1AA"
                      fontSize={10}
                      textAnchor="end"
                    >
                      {formatearNumero(valor)}
                    </SvgText>
                  </Svg>
                );
              })}

              {puntos.length > 1 && (
                <>
                  <Polygon points={area} fill="#A855F7" opacity={0.12} />

                  <Polyline
                    points={linea}
                    fill="none"
                    stroke="#A855F7"
                    strokeWidth={3}
                    strokeLinejoin="round"
                    strokeLinecap="round"
                  />
                </>
              )}

              {puntos.map((punto, indice) => (
                <Svg key={punto.id} width={ancho} height={alto}>
                  <Circle
                    cx={punto.x}
                    cy={punto.y}
                    r={4.5}
                    fill="#C084FC"
                    stroke="#1C1C29"
                    strokeWidth={1.5}
                  />

                  {(puntos.length <= 5 ||
                    indice % 2 === 0 ||
                    indice === puntos.length - 1) && (
                    <SvgText
                      x={punto.x}
                      y={base + 23}
                      fill="#A1A1AA"
                      fontSize={9}
                      textAnchor="middle"
                    >
                      {punto.fecha}
                    </SvgText>
                  )}
                </Svg>
              ))}
            </Svg>

            <Text style={styles.chartInfo}>
              Últimos {datosGrafica.length} registros
            </Text>
          </View>

          <Text style={styles.historyTitle}>Historial de resultados</Text>

          {[...historial].reverse().map((ejercicio) => (
            <View key={ejercicio.id} style={styles.historyCard}>
              <View style={styles.historyHeader}>
                <Ionicons name="calendar-outline" size={21} color="#A855F7" />

                <Text style={styles.historyDate}>
                  {new Date(ejercicio.fecha).toLocaleDateString("es-MX", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </Text>
              </View>

              <View style={styles.historyStats}>
                {[
                  [ejercicio.series, "Series"],
                  [ejercicio.repeticiones, "Repeticiones por serie"],
                  [`${ejercicio.peso} kg`, "Peso"],
                ].map(([valor, titulo]) => (
                  <View key={titulo} style={styles.historyStat}>
                    <Text style={styles.historyValue}>{valor}</Text>

                    <Text style={styles.statLabel}>{titulo}</Text>
                  </View>
                ))}
              </View>
            </View>
          ))}

          <View style={styles.syncInfo}>
            <Ionicons name="cloud-outline" size={20} color="#A855F7" />

            <Text style={styles.syncText}>
              Resultados obtenidos de tu cuenta
            </Text>
          </View>
        </>
      )}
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
    maxWidth: 800,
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
    marginBottom: 25,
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
    textAlign: "center",
  },
  refreshButton: {
    backgroundColor: "#1C1C29",
    borderRadius: 12,
    padding: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 9,
    marginBottom: 20,
  },
  refreshText: {
    color: "#A855F7",
    fontSize: 14,
    fontWeight: "600",
  },
  selectorCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 18,
    marginBottom: 20,
  },
  label: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
    marginBottom: 12,
  },
  selector: {
    backgroundColor: "#101018",
    borderWidth: 1,
    borderColor: "#383849",
    borderRadius: 12,
    padding: 15,
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  selectorInfo: {
    flex: 1,
  },
  selectorText: {
    color: "#FFFFFF",
    fontSize: 16,
    fontWeight: "600",
  },
  groupText: {
    color: "#A855F7",
    fontSize: 12,
    marginTop: 5,
  },
  options: {
    marginTop: 12,
  },
  option: {
    backgroundColor: "#101018",
    padding: 14,
    borderRadius: 10,
    marginBottom: 8,
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderColor: "transparent",
  },
  optionSelected: {
    borderColor: "#A855F7",
    backgroundColor: "#302044",
  },
  optionText: {
    color: "#FFFFFF",
    fontSize: 14,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginBottom: 10,
  },
  statCard: {
    width: "48%",
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 18,
    alignItems: "center",
    marginBottom: 15,
  },
  statValue: {
    color: "#FFFFFF",
    fontSize: 23,
    fontWeight: "bold",
    marginTop: 12,
  },
  statLabel: {
    color: "#A1A1AA",
    fontSize: 11,
    marginTop: 6,
    textAlign: "center",
  },
  tabs: {
    flexDirection: "row",
    backgroundColor: "#1C1C29",
    borderRadius: 14,
    padding: 5,
    gap: 5,
    marginBottom: 20,
  },
  tab: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 10,
    alignItems: "center",
  },
  tabActive: {
    backgroundColor: "#7C3AED",
  },
  tabText: {
    color: "#A1A1AA",
    fontSize: 12,
    fontWeight: "600",
  },
  tabTextActive: {
    color: "#FFFFFF",
  },
  chartCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 18,
    padding: 15,
    marginBottom: 25,
  },
  sectionTitle: {
    color: "#FFFFFF",
    fontSize: 18,
    fontWeight: "bold",
    marginBottom: 15,
  },
  chartInfo: {
    color: "#A1A1AA",
    fontSize: 12,
    textAlign: "center",
  },
  historyTitle: {
    color: "#FFFFFF",
    fontSize: 20,
    fontWeight: "bold",
    marginBottom: 18,
  },
  historyCard: {
    backgroundColor: "#1C1C29",
    borderRadius: 16,
    padding: 16,
    marginBottom: 15,
  },
  historyHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 9,
    marginBottom: 15,
  },
  historyDate: {
    color: "#FFFFFF",
    fontSize: 14,
    fontWeight: "600",
  },
  historyStats: {
    flexDirection: "row",
    gap: 8,
  },
  historyStat: {
    flex: 1,
    backgroundColor: "#101018",
    borderRadius: 12,
    paddingVertical: 15,
    paddingHorizontal: 4,
    alignItems: "center",
  },
  historyValue: {
    color: "#FFFFFF",
    fontSize: 18,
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
    fontSize: 18,
    fontWeight: "bold",
    marginTop: 18,
    textAlign: "center",
  },
  emptyText: {
    color: "#A1A1AA",
    fontSize: 14,
    marginTop: 12,
    textAlign: "center",
  },
  errorText: {
    color: "#F87171",
    fontSize: 14,
    marginTop: 15,
    textAlign: "center",
  },
  primaryButton: {
    backgroundColor: "#7C3AED",
    borderRadius: 12,
    padding: 16,
    marginTop: 20,
  },
  primaryText: {
    color: "#FFFFFF",
    fontSize: 15,
    fontWeight: "bold",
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
