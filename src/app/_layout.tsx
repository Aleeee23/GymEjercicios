import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { AuthProvider, useAuth } from "../context/AuthContext";

function Navegacion() {
  const { usuario, cargando } = useAuth();

  if (cargando) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator size="large" color="#A855F7" />
      </View>
    );
  }

  return (
    <>
      <StatusBar style="light" />

      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: {
            backgroundColor: "#0B0B12",
          },
        }}
      >
        <Stack.Protected guard={!usuario}>
          <Stack.Screen name="login" />
          <Stack.Screen name="registro-usuario" />
        </Stack.Protected>

        <Stack.Protected guard={!!usuario}>
          <Stack.Screen name="index" />
          <Stack.Screen name="registrar" />
          <Stack.Screen name="cardio" />
          <Stack.Screen name="progreso" />
          <Stack.Screen name="calendario" />
          <Stack.Screen name="perfil" />
          <Stack.Screen name="graficas" />
          <Stack.Screen name="descanso" />
          <Stack.Screen name="foto-perfil" />
          <Stack.Screen name="records" />
        </Stack.Protected>
      </Stack>
    </>
  );
}

export default function RootLayout() {
  return (
    <AuthProvider>
      <Navegacion />
    </AuthProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    backgroundColor: "#0B0B12",
    justifyContent: "center",
    alignItems: "center",
  },
});
