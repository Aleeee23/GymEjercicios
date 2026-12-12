import { Platform } from "react-native";

const API_URL =
  process.env.EXPO_PUBLIC_API_URL ||
  (Platform.OS === "android"
    ? "http://10.0.2.2:3000"
    : "http://localhost:3000");

export type Usuario = {
  id: number;
  nombre: string;
  correo: string;
  fecha_registro: string;
  edad: number | null;
  altura: number | null;
  peso: number | null;
  foto_perfil: string | null;
};

export type DatosPerfil = {
  nombre: string;
  correo: string;
  edad: number | null;
  altura: number | null;
  peso: number | null;
  passwordActual?: string;
};

export type DatosEjercicio = {
  nombre: string;
  grupo: string;
  series: string;
  repeticiones: string;
  peso: string;
};

export type Ejercicio = DatosEjercicio & {
  id: string;
  fecha: string;
};

export type DatosCardio = {
  pasos: number;
  duracion_segundos: number;
  distancia_metros: number;
};

export type SesionCardio = DatosCardio & {
  id: string;
  fecha: string;
};

async function peticion<T>(
  ruta: string,
  opciones: RequestInit = {},
): Promise<T> {
  let respuesta: Response;

  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      ...opciones,
      headers: {
        "Content-Type": "application/json",
        ...opciones.headers,
      },
    });
  } catch {
    throw new Error(
      "No se pudo conectar con el servidor. Comprueba que el backend esté funcionando.",
    );
  }

  let datos;

  try {
    datos = await respuesta.json();
  } catch {
    throw new Error("El servidor devolvió una respuesta no válida.");
  }

  if (!respuesta.ok) {
    throw new Error(
      datos?.mensaje || "Ocurrió un error al realizar la solicitud.",
    );
  }

  return datos as T;
}

export function registrarUsuario(
  nombre: string,
  correo: string,
  password: string,
  confirmarPassword: string,
) {
  return peticion<{
    mensaje: string;
    usuario: Usuario;
  }>("/api/auth/registro", {
    method: "POST",
    body: JSON.stringify({
      nombre,
      correo,
      password,
      confirmarPassword,
    }),
  });
}

export function iniciarSesion(correo: string, password: string) {
  return peticion<{
    mensaje: string;
    token: string;
    usuario: Usuario;
  }>("/api/auth/login", {
    method: "POST",
    body: JSON.stringify({
      correo,
      password,
    }),
  });
}

export function obtenerPerfil(token: string) {
  return peticion<{
    usuario: Usuario;
  }>("/api/auth/perfil", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function editarPerfil(token: string, datos: DatosPerfil) {
  return peticion<{
    mensaje: string;
    usuario: Usuario;
  }>("/api/auth/perfil", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(datos),
  });
}

export function guardarFotoPerfil(token: string, foto: string) {
  return peticion<{
    mensaje: string;
    usuario: Usuario;
  }>("/api/auth/foto", {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify({
      foto,
    }),
  });
}

export function eliminarFotoPerfil(token: string) {
  return peticion<{
    mensaje: string;
    usuario: Usuario;
  }>("/api/auth/foto", {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function obtenerEjercicios(token: string) {
  return peticion<{
    ejercicios: Ejercicio[];
  }>("/api/ejercicios", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function obtenerEjercicio(token: string, id: string) {
  return peticion<{
    ejercicio: Ejercicio;
  }>(`/api/ejercicios/${encodeURIComponent(id)}`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function registrarEjercicio(token: string, datos: DatosEjercicio) {
  return peticion<{
    mensaje: string;
    ejercicio: Ejercicio;
  }>("/api/ejercicios", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(datos),
  });
}

export function editarEjercicio(
  token: string,
  id: string,
  datos: DatosEjercicio,
) {
  return peticion<{
    mensaje: string;
    ejercicio: Ejercicio;
  }>(`/api/ejercicios/${encodeURIComponent(id)}`, {
    method: "PUT",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(datos),
  });
}

export function eliminarEjercicio(token: string, id: string) {
  return peticion<{
    mensaje: string;
  }>(`/api/ejercicios/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function obtenerSesionesCardio(token: string) {
  return peticion<{
    sesiones: SesionCardio[];
  }>("/api/cardio", {
    method: "GET",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}

export function registrarSesionCardio(token: string, datos: DatosCardio) {
  return peticion<{
    mensaje: string;
    sesion: SesionCardio;
  }>("/api/cardio", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(datos),
  });
}

export function eliminarSesionCardio(token: string, id: string) {
  return peticion<{
    mensaje: string;
  }>(`/api/cardio/${encodeURIComponent(id)}`, {
    method: "DELETE",
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
}
