# SCTF Mobile Tracker

La implementación Android-first vive en `apps/mobile`: React Native 0.81.5 y
`react-native-traccar-client-sdk` 1.0.11. El teléfono transmite directamente a
SCTF mediante el adaptador OsmAnd; Traccar Server no se despliega.

- [Especificación de interfaz](app-specification.md)
- [Comportamiento de rastreo](tracking-behavior.md)

Estado: implementación inicial compilable en TypeScript; las pruebas Android en
emulador y dispositivo físico continúan pendientes de evidencia.
