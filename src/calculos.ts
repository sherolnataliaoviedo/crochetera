interface MedidasPrueba {
  ancho: number;
  alto: number;
  duracionSegundos: number;
  gramos: number;
}

export type RecuentoPrueba =
  | { puntosPorVuelta: number; vueltas: number }
  | { puntosTotales: number };

export type Prueba = MedidasPrueba & RecuentoPrueba;

export interface DatosPatron {
  puntos: number;
  gramosOvillo: number;
  precioOvillo: number;
  tarifaHora: number;
  margenLana?: number;
  porcentajeGanancia?: number;
}

export const MARGEN_LANA_PREDETERMINADO = 10;

export function esEnteroPositivo(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isSafeInteger(valor) && valor > 0;
}

function esPositivo(valor: unknown): valor is number {
  return typeof valor === 'number' && Number.isFinite(valor) && valor > 0;
}

export function contarPuntos(puntosPorVuelta: number, vueltas: number) {
  return puntosPorVuelta * vueltas;
}

export function totalDePuntos(recuento: RecuentoPrueba) {
  return 'puntosTotales' in recuento
    ? recuento.puntosTotales
    : contarPuntos(recuento.puntosPorVuelta, recuento.vueltas);
}

export function tiempoEnSegundos(minutos: number, segundos: number) {
  return minutos * 60 + segundos;
}

export function esPrueba(valor: unknown): valor is Prueba {
  if (typeof valor !== 'object' || valor === null) return false;
  const prueba = valor as Partial<MedidasPrueba> & {
    puntosPorVuelta?: unknown; vueltas?: unknown; puntosTotales?: unknown;
  };
  const recuentoValido = 'puntosTotales' in prueba
    ? esEnteroPositivo(prueba.puntosTotales)
    : esEnteroPositivo(prueba.puntosPorVuelta) && esEnteroPositivo(prueba.vueltas)
      && esEnteroPositivo(contarPuntos(prueba.puntosPorVuelta, prueba.vueltas));

  return recuentoValido && [prueba.ancho, prueba.alto, prueba.duracionSegundos, prueba.gramos].every(esPositivo);
}

export function calcularPrueba(prueba: Prueba) {
  const puntosTotales = totalDePuntos(prueba);
  return {
    puntosTotales,
    puntosPorCm2: puntosTotales / (prueba.ancho * prueba.alto),
    segundosPorPunto: prueba.duracionSegundos / puntosTotales,
    gramosPorPunto: prueba.gramos / puntosTotales,
  };
}

export function calcularCostoPorGramo(gramosOvillo: number, precioOvillo: number) {
  return precioOvillo / gramosOvillo;
}

export function calcularPatron(prueba: Prueba, patron: DatosPatron) {
  const { puntos, gramosOvillo, precioOvillo, tarifaHora,
    margenLana = MARGEN_LANA_PREDETERMINADO, porcentajeGanancia = 0 } = patron;
  const muestra = calcularPrueba(prueba);
  const horas = puntos * muestra.segundosPorPunto / 3600;
  const gramosBase = puntos * muestra.gramosPorPunto;
  const gramosExtra = gramosBase * (margenLana / 100);
  const gramos = gramosBase + gramosExtra;
  const ovillosUsados = gramos / gramosOvillo;
  // Evita sumar un ovillo si el resultado supera un entero solo por ruido decimal.
  const ovillos = Math.ceil(ovillosUsados - ovillosUsados * Number.EPSILON);
  const costoMaterial = gramos * calcularCostoPorGramo(gramosOvillo, precioOvillo);
  const manoDeObra = horas * tarifaHora;
  const subtotal = costoMaterial + manoDeObra;
  const ganancia = subtotal * (porcentajeGanancia / 100);

  return {
    area: puntos / muestra.puntosPorCm2,
    horas,
    gramosBase,
    gramosExtra,
    gramos,
    ovillos,
    costoMaterial,
    manoDeObra,
    subtotal,
    ganancia,
    precioJusto: subtotal + ganancia,
  };
}

export type ResultadoPatron = ReturnType<typeof calcularPatron>;

export function diferenciaDeHoras(horasEstimadas: number, horasReales: number) {
  const diferencia = horasReales - horasEstimadas;
  const tolerancia = Number.EPSILON * Math.max(horasEstimadas, horasReales);
  return Math.abs(diferencia) <= tolerancia ? 0 : diferencia;
}
