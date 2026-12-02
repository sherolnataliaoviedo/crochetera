# Crochetera

Crochetera es «Tu calculadora y cuaderno de cuentas de tejidos», una aplicación para tejedoras de crochet.

## Qué debe hacer

- Registrar el nombre de la prueba, tipo de punto, tipo de lana, tamaño del crochet en milímetros, puntos por vuelta, número de vueltas, ancho y alto en centímetros, tiempo en minutos y segundos y peso en gramos. Ofrecer un cronómetro opcional.
- Multiplicar los puntos por vuelta por el número de vueltas para obtener el total. Calcular el tiempo por punto, los gramos por punto y la densidad en puntos por cm². Mostrar un aviso amable si el cuadro pesa menos de 3 g.
- Guardar varias pruebas con nombre en el dispositivo y permitir editarlas, rehacerlas y borrarlas. Permitir marcar una prueba predeterminada y escoger otra en cada cálculo.
- Registrar el nombre, el peso completo y el costo de cada ovillo. Calcular el costo por gramo, permitir editar o borrar la lana y elegirla de una lista en la Calculadora.
- Estimar el tamaño, las horas de tejido, los gramos, los ovillos, el costo de material y un precio justo orientativo a partir de la muestra guardada, el total de puntos del patrón y los datos del ovillo. Para estimar los ovillos hace falta su peso. Para valorar el trabajo hace falta la tarifa por hora de la tejedora.
- Aplicar un margen de seguridad configurable al consumo de lana, con 10 % por defecto. Sumar material con margen, mano de obra y ganancia opcional calculada sobre el subtotal. Mostrar el desglose y guardar las estimaciones en el Historial del dispositivo.
- Registrar el nombre, la foto opcional y las horas reales de cada trabajo guardado. Mostrar la diferencia frente al tiempo estimado y conservar los datos en este navegador.
- Expresar el tamaño estimado como área cuando solo se conocen el total de puntos y la densidad. Para obtener ancho y alto se necesita información adicional sobre la forma o las proporciones.
- Llevar las cuentas del tejido. La aplicación no maneja dinero real ni procesa pagos. No usar la palabra «billetera» en la interfaz.

## Cómo debe construirse

- Usar React, Vite, TypeScript y Tailwind CSS.
- Hacer una aplicación web progresiva (PWA) instalable en celulares. Diseñar primero para pantallas pequeñas.
- Escribir toda la interfaz, incluidos los mensajes de error, en español de Colombia.
- Permitir trabajar sin cuenta con IndexedDB y localStorage. Con una cuenta de Supabase Auth, guardar las pruebas, lanas, trabajos y fotos en el perfil de la usuaria y permitir copiar los datos previos del navegador.
- Proteger los perfiles y las fotos en Supabase con Row Level Security. En el navegador usar solo la URL y clave publicable.
- Mantener el código claro y las fórmulas en un archivo propio, separado de la interfaz. Cubrir los cálculos con pruebas automáticas.

## Cómo colaborar

- Explicar los cambios en español sencillo. La usuaria es tejedora y no necesita saber programar para usar la aplicación.
- Incluir en cada entrega pasos concretos para probar lo que se hizo y explicar qué resultado se espera.
