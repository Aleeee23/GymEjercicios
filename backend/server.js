require("dotenv").config();

const express = require("express");
const cors = require("cors");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { randomUUID } = require("crypto");
const db = require("./database");

const app = express();
const PORT = process.env.PORT || 3000;
const JWT_SECRET = process.env.JWT_SECRET;

if (!JWT_SECRET || JWT_SECRET.length < 32) {
  throw new Error("JWT_SECRET debe tener al menos 32 caracteres.");
}

app.use(cors());
app.use(express.json({ limit: "2mb" }));

function usuarioPublico(usuario) {
  return {
    id: usuario.id,
    nombre: usuario.nombre,
    correo: usuario.correo,
    fecha_registro: usuario.fecha_registro,
    edad: usuario.edad,
    altura: usuario.altura,
    peso: usuario.peso,
    foto_perfil: usuario.foto_perfil,
  };
}

function generarToken(usuario) {
  return jwt.sign({}, JWT_SECRET, {
    subject: String(usuario.id),
    expiresIn: "7d",
    issuer: "GymEjercicios",
    audience: "GymEjerciciosApp",
    algorithm: "HS256",
  });
}

function autenticar(req, res, next) {
  const authorization = req.headers.authorization;

  if (!authorization || !authorization.startsWith("Bearer ")) {
    return res.status(401).json({
      mensaje: "No se proporcionó un token válido.",
    });
  }

  try {
    const token = authorization.slice(7);

    const datos = jwt.verify(token, JWT_SECRET, {
      algorithms: ["HS256"],
      issuer: "GymEjercicios",
      audience: "GymEjerciciosApp",
    });

    const usuarioId = Number(datos.sub);

    if (!Number.isSafeInteger(usuarioId)) {
      throw new Error("Token inválido");
    }

    const usuario = db
      .prepare("SELECT id FROM usuarios WHERE id = ?")
      .get(usuarioId);

    if (!usuario) {
      throw new Error("Usuario inexistente");
    }

    req.usuarioId = usuarioId;

    next();
  } catch {
    return res.status(401).json({
      mensaje: "La sesión no es válida o ha expirado.",
    });
  }
}

function correoValido(correo) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo);
}

function numeroOpcional(valor, minimo, maximo, entero = false) {
  if (valor === null || valor === undefined || valor === "") {
    return null;
  }

  if (typeof valor !== "number" && typeof valor !== "string") {
    throw new Error("Valor numérico inválido.");
  }

  const numero = Number(String(valor).replace(",", "."));

  if (
    !Number.isFinite(numero) ||
    numero < minimo ||
    numero > maximo ||
    (entero && !Number.isInteger(numero))
  ) {
    throw new Error("Valor numérico fuera de rango.");
  }

  return numero;
}

function validarEjercicio(datos) {
  const nombre = typeof datos.nombre === "string" ? datos.nombre.trim() : "";

  const grupo = typeof datos.grupo === "string" ? datos.grupo.trim() : "";

  const series = Number(datos.series);
  const repeticiones = Number(datos.repeticiones);

  const peso =
    datos.peso === "" || datos.peso === null || datos.peso === undefined
      ? 0
      : Number(String(datos.peso).replace(",", "."));

  if (nombre.length < 3 || nombre.length > 150) {
    throw new Error("El nombre del ejercicio no es válido.");
  }

  if (!grupo || grupo.length > 100) {
    throw new Error("El grupo muscular no es válido.");
  }

  if (!Number.isSafeInteger(series) || series <= 0) {
    throw new Error("Las series deben ser mayores a cero.");
  }

  if (!Number.isSafeInteger(repeticiones) || repeticiones <= 0) {
    throw new Error("Las repeticiones deben ser mayores a cero.");
  }

  if (!Number.isFinite(peso) || peso < 0) {
    throw new Error("El peso no es válido.");
  }

  return {
    nombre,
    grupo,
    series,
    repeticiones,
    peso,
  };
}

function ejercicioPublico(ejercicio) {
  return {
    id: ejercicio.id,
    nombre: ejercicio.nombre,
    grupo: ejercicio.grupo,
    series: String(ejercicio.series),
    repeticiones: String(ejercicio.repeticiones),
    peso: String(ejercicio.peso),
    fecha: ejercicio.fecha,
  };
}

function sesionPublica(sesion) {
  return {
    id: sesion.id,
    pasos: sesion.pasos,
    duracion_segundos: sesion.duracion_segundos,
    distancia_metros: sesion.distancia_metros,
    fecha: sesion.fecha,
  };
}

app.get("/", (req, res) => {
  res.json({
    mensaje: "Backend de GymEjercicios funcionando.",
  });
});

app.post("/api/auth/registro", async (req, res) => {
  try {
    const nombre =
      typeof req.body.nombre === "string" ? req.body.nombre.trim() : "";

    const correo =
      typeof req.body.correo === "string"
        ? req.body.correo.trim().toLowerCase()
        : "";

    const { password, confirmarPassword } = req.body;

    if (!nombre || nombre.length > 150) {
      return res.status(400).json({
        mensaje: "Ingresa un nombre válido.",
      });
    }

    if (!correoValido(correo) || correo.length > 254) {
      return res.status(400).json({
        mensaje: "Ingresa un correo válido.",
      });
    }

    if (
      typeof password !== "string" ||
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        mensaje: "La contraseña no cumple los requisitos.",
      });
    }

    if (password !== confirmarPassword) {
      return res.status(400).json({
        mensaje: "Las contraseñas no coinciden.",
      });
    }

    const existente = db
      .prepare("SELECT id FROM usuarios WHERE correo = ?")
      .get(correo);

    if (existente) {
      return res.status(409).json({
        mensaje: "El correo ya está registrado.",
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const resultado = db
      .prepare(
        `
        INSERT INTO usuarios (
          nombre,
          correo,
          password_hash
        )
        VALUES (?, ?, ?)
      `,
      )
      .run(nombre, correo, passwordHash);

    const usuario = db
      .prepare("SELECT * FROM usuarios WHERE id = ?")
      .get(resultado.lastInsertRowid);

    return res.status(201).json({
      mensaje: "Usuario registrado correctamente.",
      usuario: usuarioPublico(usuario),
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({
        mensaje: "El correo ya está registrado.",
      });
    }

    return res.status(500).json({
      mensaje: "No se pudo registrar el usuario.",
    });
  }
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const correo =
      typeof req.body.correo === "string"
        ? req.body.correo.trim().toLowerCase()
        : "";

    const { password } = req.body;

    if (!correo || typeof password !== "string") {
      return res.status(400).json({
        mensaje: "Completa todos los campos.",
      });
    }

    const usuario = db
      .prepare("SELECT * FROM usuarios WHERE correo = ?")
      .get(correo);

    if (!usuario || !(await bcrypt.compare(password, usuario.password_hash))) {
      return res.status(401).json({
        mensaje: "Correo o contraseña incorrectos.",
      });
    }

    return res.json({
      mensaje: "Inicio de sesión exitoso.",
      token: generarToken(usuario),
      usuario: usuarioPublico(usuario),
    });
  } catch {
    return res.status(500).json({
      mensaje: "No se pudo iniciar sesión.",
    });
  }
});

app.get("/api/auth/perfil", autenticar, (req, res) => {
  const usuario = db
    .prepare("SELECT * FROM usuarios WHERE id = ?")
    .get(req.usuarioId);

  return res.json({
    usuario: usuarioPublico(usuario),
  });
});

app.put("/api/auth/perfil", autenticar, async (req, res) => {
  try {
    const nombre =
      typeof req.body.nombre === "string" ? req.body.nombre.trim() : "";

    const correo =
      typeof req.body.correo === "string"
        ? req.body.correo.trim().toLowerCase()
        : "";

    if (!nombre || nombre.length > 150) {
      return res.status(400).json({
        mensaje: "Ingresa un nombre válido.",
      });
    }

    if (!correoValido(correo) || correo.length > 254) {
      return res.status(400).json({
        mensaje: "Ingresa un correo válido.",
      });
    }

    let edad;
    let altura;
    let peso;

    try {
      edad = numeroOpcional(req.body.edad, 1, 120, true);
      altura = numeroOpcional(req.body.altura, 30, 300);
      peso = numeroOpcional(req.body.peso, 1, 700);
    } catch {
      return res.status(400).json({
        mensaje: "Revisa los valores de edad, altura y peso.",
      });
    }

    const usuario = db
      .prepare("SELECT * FROM usuarios WHERE id = ?")
      .get(req.usuarioId);

    if (correo !== usuario.correo) {
      const passwordActual = req.body.passwordActual;

      if (
        typeof passwordActual !== "string" ||
        !(await bcrypt.compare(passwordActual, usuario.password_hash))
      ) {
        return res.status(403).json({
          mensaje: "La contraseña actual es incorrecta.",
        });
      }
    }

    const existente = db
      .prepare(
        `
        SELECT id FROM usuarios
        WHERE correo = ? AND id != ?
      `,
      )
      .get(correo, req.usuarioId);

    if (existente) {
      return res.status(409).json({
        mensaje: "El correo ya está registrado.",
      });
    }

    db.prepare(
      `
      UPDATE usuarios
      SET nombre = ?,
          correo = ?,
          edad = ?,
          altura = ?,
          peso = ?
      WHERE id = ?
    `,
    ).run(nombre, correo, edad, altura, peso, req.usuarioId);

    const actualizado = db
      .prepare("SELECT * FROM usuarios WHERE id = ?")
      .get(req.usuarioId);

    return res.json({
      mensaje: "Perfil actualizado correctamente.",
      usuario: usuarioPublico(actualizado),
    });
  } catch (error) {
    if (error.code === "SQLITE_CONSTRAINT_UNIQUE") {
      return res.status(409).json({
        mensaje: "El correo ya está registrado.",
      });
    }

    return res.status(500).json({
      mensaje: "No se pudo actualizar el perfil.",
    });
  }
});

app.put("/api/auth/foto", autenticar, (req, res) => {
  try {
    const { foto } = req.body;

    if (
      typeof foto !== "string" ||
      !foto.startsWith("data:image/jpeg;base64,")
    ) {
      return res.status(400).json({
        mensaje: "La fotografía debe estar en formato JPEG.",
      });
    }

    const base64 = foto.slice("data:image/jpeg;base64,".length);

    if (
      !base64 ||
      base64.length % 4 !== 0 ||
      !/^[A-Za-z0-9+/]+={0,2}$/.test(base64)
    ) {
      return res.status(400).json({
        mensaje: "La fotografía no es válida.",
      });
    }

    const imagen = Buffer.from(base64, "base64");

    if (imagen.length > 1024 * 1024) {
      return res.status(413).json({
        mensaje: "La fotografía no debe superar 1 MB.",
      });
    }

    if (
      imagen.length < 4 ||
      imagen[0] !== 0xff ||
      imagen[1] !== 0xd8 ||
      imagen[2] !== 0xff ||
      imagen[imagen.length - 2] !== 0xff ||
      imagen[imagen.length - 1] !== 0xd9
    ) {
      return res.status(400).json({
        mensaje: "El archivo no contiene una fotografía JPEG válida.",
      });
    }

    db.prepare(
      `
      UPDATE usuarios
      SET foto_perfil = ?
      WHERE id = ?
    `,
    ).run(foto, req.usuarioId);

    const usuario = db
      .prepare("SELECT * FROM usuarios WHERE id = ?")
      .get(req.usuarioId);

    return res.json({
      mensaje: "Fotografía guardada correctamente.",
      usuario: usuarioPublico(usuario),
    });
  } catch {
    return res.status(500).json({
      mensaje: "No se pudo guardar la fotografía.",
    });
  }
});

app.delete("/api/auth/foto", autenticar, (req, res) => {
  try {
    db.prepare(
      `
      UPDATE usuarios
      SET foto_perfil = NULL
      WHERE id = ?
    `,
    ).run(req.usuarioId);

    const usuario = db
      .prepare("SELECT * FROM usuarios WHERE id = ?")
      .get(req.usuarioId);

    return res.json({
      mensaje: "Fotografía eliminada correctamente.",
      usuario: usuarioPublico(usuario),
    });
  } catch {
    return res.status(500).json({
      mensaje: "No se pudo eliminar la fotografía.",
    });
  }
});

app.get("/api/ejercicios", autenticar, (req, res) => {
  const ejercicios = db
    .prepare(
      `
      SELECT * FROM ejercicios
      WHERE usuario_id = ?
      ORDER BY fecha DESC
    `,
    )
    .all(req.usuarioId);

  return res.json({
    ejercicios: ejercicios.map(ejercicioPublico),
  });
});

app.get("/api/ejercicios/:id", autenticar, (req, res) => {
  const ejercicio = db
    .prepare(
      `
      SELECT * FROM ejercicios
      WHERE id = ? AND usuario_id = ?
    `,
    )
    .get(req.params.id, req.usuarioId);

  if (!ejercicio) {
    return res.status(404).json({
      mensaje: "Ejercicio no encontrado.",
    });
  }

  return res.json({
    ejercicio: ejercicioPublico(ejercicio),
  });
});

app.post("/api/ejercicios", autenticar, (req, res) => {
  let datos;

  try {
    datos = validarEjercicio(req.body);
  } catch (error) {
    return res.status(400).json({
      mensaje: error.message,
    });
  }

  const id = randomUUID();
  const fecha = new Date().toISOString();

  db.prepare(
    `
    INSERT INTO ejercicios (
      id,
      usuario_id,
      nombre,
      grupo,
      series,
      repeticiones,
      peso,
      fecha
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `,
  ).run(
    id,
    req.usuarioId,
    datos.nombre,
    datos.grupo,
    datos.series,
    datos.repeticiones,
    datos.peso,
    fecha,
  );

  const ejercicio = db
    .prepare(
      `
      SELECT * FROM ejercicios
      WHERE id = ? AND usuario_id = ?
    `,
    )
    .get(id, req.usuarioId);

  return res.status(201).json({
    mensaje: "Ejercicio registrado correctamente.",
    ejercicio: ejercicioPublico(ejercicio),
  });
});

app.put("/api/ejercicios/:id", autenticar, (req, res) => {
  let datos;

  try {
    datos = validarEjercicio(req.body);
  } catch (error) {
    return res.status(400).json({
      mensaje: error.message,
    });
  }

  const resultado = db
    .prepare(
      `
      UPDATE ejercicios
      SET nombre = ?,
          grupo = ?,
          series = ?,
          repeticiones = ?,
          peso = ?
      WHERE id = ? AND usuario_id = ?
    `,
    )
    .run(
      datos.nombre,
      datos.grupo,
      datos.series,
      datos.repeticiones,
      datos.peso,
      req.params.id,
      req.usuarioId,
    );

  if (resultado.changes === 0) {
    return res.status(404).json({
      mensaje: "Ejercicio no encontrado.",
    });
  }

  const ejercicio = db
    .prepare(
      `
      SELECT * FROM ejercicios
      WHERE id = ? AND usuario_id = ?
    `,
    )
    .get(req.params.id, req.usuarioId);

  return res.json({
    mensaje: "Ejercicio actualizado correctamente.",
    ejercicio: ejercicioPublico(ejercicio),
  });
});

app.delete("/api/ejercicios/:id", autenticar, (req, res) => {
  const resultado = db
    .prepare(
      `
      DELETE FROM ejercicios
      WHERE id = ? AND usuario_id = ?
    `,
    )
    .run(req.params.id, req.usuarioId);

  if (resultado.changes === 0) {
    return res.status(404).json({
      mensaje: "Ejercicio no encontrado.",
    });
  }

  return res.json({
    mensaje: "Ejercicio eliminado correctamente.",
  });
});

app.get("/api/cardio", autenticar, (req, res) => {
  const sesiones = db
    .prepare(
      `
      SELECT * FROM sesiones_cardio
      WHERE usuario_id = ?
      ORDER BY fecha DESC
    `,
    )
    .all(req.usuarioId);

  return res.json({
    sesiones: sesiones.map(sesionPublica),
  });
});

app.post("/api/cardio", autenticar, (req, res) => {
  const { pasos, duracion_segundos, distancia_metros } = req.body;

  if (
    !Number.isSafeInteger(pasos) ||
    pasos < 0 ||
    !Number.isSafeInteger(duracion_segundos) ||
    duracion_segundos <= 0 ||
    !Number.isFinite(distancia_metros) ||
    distancia_metros < 0
  ) {
    return res.status(400).json({
      mensaje: "Los datos de cardio no son válidos.",
    });
  }

  const id = randomUUID();
  const fecha = new Date().toISOString();

  db.prepare(
    `
    INSERT INTO sesiones_cardio (
      id,
      usuario_id,
      pasos,
      duracion_segundos,
      distancia_metros,
      fecha
    )
    VALUES (?, ?, ?, ?, ?, ?)
  `,
  ).run(id, req.usuarioId, pasos, duracion_segundos, distancia_metros, fecha);

  const sesion = db
    .prepare(
      `
      SELECT * FROM sesiones_cardio
      WHERE id = ? AND usuario_id = ?
    `,
    )
    .get(id, req.usuarioId);

  return res.status(201).json({
    mensaje: "Sesión de cardio guardada correctamente.",
    sesion: sesionPublica(sesion),
  });
});

app.delete("/api/cardio/:id", autenticar, (req, res) => {
  const resultado = db
    .prepare(
      `
      DELETE FROM sesiones_cardio
      WHERE id = ? AND usuario_id = ?
    `,
    )
    .run(req.params.id, req.usuarioId);

  if (resultado.changes === 0) {
    return res.status(404).json({
      mensaje: "Sesión de cardio no encontrada.",
    });
  }

  return res.json({
    mensaje: "Sesión de cardio eliminada correctamente.",
  });
});

app.use((error, req, res, next) => {
  if (error.type === "entity.too.large") {
    return res.status(413).json({
      mensaje: "El archivo supera el tamaño permitido.",
    });
  }

  if (error.type === "entity.parse.failed") {
    return res.status(400).json({
      mensaje: "Los datos enviados no son válidos.",
    });
  }

  console.error(error);

  return res.status(500).json({
    mensaje: "Ocurrió un error en el servidor.",
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Servidor GymEjercicios funcionando en el puerto ${PORT}`);
});
