import test from 'node:test';
import assert from 'node:assert/strict';
import { calcularCostoPorGramo, calcularPatron, calcularPrueba, contarPuntos, diferenciaDeHoras, esPrueba, tiempoEnSegundos } from './calculos.ts';

const prueba = { ancho: 10, alto: 10, puntosPorVuelta: 10, vueltas: 10, duracionSegundos: 1800, gramos: 20 };

test('un cuadro de 10 puntos y 10 vueltas tiene 100 puntos', () => {
  assert.equal(contarPuntos(10, 10), 100);
  assert.deepEqual(calcularPrueba(prueba), {
    puntosTotales: 100,
    puntosPorCm2: 1,
    segundosPorPunto: 18,
    gramosPorPunto: 0.2,
  });
});

test('usa puntos y vueltas diferentes, minutos y segundos y un peso decimal', () => {
  assert.equal(tiempoEnSegundos(4, 12), 252);
  assert.deepEqual(calcularPrueba({
    puntosPorVuelta: 12, vueltas: 7, ancho: 7, alto: 4,
    duracionSegundos: tiempoEnSegundos(4, 12), gramos: 2.1,
  }), {
    puntosTotales: 84,
    puntosPorCm2: 3,
    segundosPorPunto: 3,
    gramosPorPunto: 0.025,
  });
});

test('una prueba anterior conserva el total y el tiempo disponibles', () => {
  const anterior = { ancho: 10, alto: 10, puntosTotales: 100, duracionSegundos: 90, gramos: 20 };
  assert.equal(esPrueba(anterior), true);
  assert.equal(calcularPrueba(anterior).segundosPorPunto, 0.9);
});

test('redondea los ovillos hacia arriba y cobra solo la lana usada', () => {
  assert.deepEqual(calcularPatron(prueba, {
    puntos: 750, gramosOvillo: 100, precioOvillo: 12000, tarifaHora: 8000, margenLana: 0,
  }), {
    area: 750, horas: 3.75, gramosBase: 150, gramosExtra: 0, gramos: 150, ovillos: 2,
    costoMaterial: 18000, manoDeObra: 30000, subtotal: 48000, ganancia: 0, precioJusto: 48000,
  });
});

test('rechaza datos que no forman una prueba válida', () => {
  assert.equal(esPrueba(prueba), true);
  assert.equal(esPrueba({ ...prueba, puntosPorVuelta: 2.5 }), false);
  assert.equal(esPrueba({ ...prueba, vueltas: 0 }), false);
  assert.equal(esPrueba({ ...prueba, ancho: 0 }), false);
  assert.equal(esPrueba({ ...prueba, duracionSegundos: Infinity }), false);
  assert.equal(esPrueba(null), false);
});

test('un ovillo exacto no se redondea a dos por la precisión decimal', () => {
  const resultado = calcularPatron({ ...prueba, gramos: 7 }, {
    puntos: 100, gramosOvillo: 7, precioOvillo: 12000, tarifaHora: 8000, margenLana: 0,
  });
  assert.equal(resultado.ovillos, 1);
});
test('calcula el costo por gramo a partir de un ovillo completo', () => {
  assert.equal(calcularCostoPorGramo(100, 12000), 120);
  assert.equal(calcularCostoPorGramo(80, 12600), 157.5);
  assert.equal(calcularCostoPorGramo(50, 0), 0);
});

test('agrega 10 % de lana por defecto y cobra el material con margen', () => {
  assert.deepEqual(calcularPatron(prueba, {
    puntos: 750, gramosOvillo: 100, precioOvillo: 12000, tarifaHora: 8000,
  }), {
    area: 750, horas: 3.75, gramosBase: 150, gramosExtra: 15, gramos: 165, ovillos: 2,
    costoMaterial: 19800, manoDeObra: 30000, subtotal: 49800, ganancia: 0, precioJusto: 49800,
  });
});

test('usa el margen indicado para los ovillos y calcula la ganancia sobre el subtotal', () => {
  assert.deepEqual(calcularPatron(prueba, {
    puntos: 500, gramosOvillo: 100, precioOvillo: 12000, tarifaHora: 8000,
    margenLana: 5, porcentajeGanancia: 20,
  }), {
    area: 500, horas: 2.5, gramosBase: 100, gramosExtra: 5, gramos: 105, ovillos: 2,
    costoMaterial: 12600, manoDeObra: 20000, subtotal: 32600, ganancia: 6520, precioJusto: 39120,
  });
});

test('compara las horas reales con las estimadas', () => {
  assert.equal(diferenciaDeHoras(3.75, 4.5), 0.75);
  assert.equal(diferenciaDeHoras(3.75, 3), -0.75);
  assert.equal(diferenciaDeHoras(3.75, 3.75), 0);
  assert.equal(diferenciaDeHoras(0.1 + 0.2, 0.3), 0);
});
