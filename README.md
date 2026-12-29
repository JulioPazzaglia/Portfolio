# Julio Pazzaglia — Portfolio

## Estructura

```
app/
  layout.js       Metadata, SEO, fuentes (Space Grotesk, Inter, JetBrains Mono)
  page.js         Ensambla todas las secciones
  globals.css     Reset, grilla de fondo, accesibilidad (focus, reduced-motion)
components/
  ui/             WindowFrame, Button, Badge — el sistema de diseño reutilizable
  navigation/     Navbar (con menú mobile accesible)
  hero/           Hero
  projects/       ProjectGrid (con filtro por categoría) + ProjectCard
  about/          AboutSection + SkillsSection
  contact/        ContactSection + CopyEmailButton
data/
  projects.js     Toda la info de proyectos vive acá — para agregar uno nuevo,
                  sumá un objeto a este array, no toques los componentes.
```
