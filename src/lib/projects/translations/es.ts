/**
 * Spanish translations of portfolio projects, keyed by project id.
 *
 * Each entry keeps the exact English text it was translated from (`source`).
 * A Spanish field is shown only while the project's live English field still
 * matches its source, so editing a project in the admin never leaves a stale
 * translation on the site: that field falls back to English until the entry
 * here is updated. Projects with no entry are shown in English.
 *
 * To add or update a translation: copy the project's current English name,
 * summary and description into `source`, and write the Spanish in `es`.
 */
export type ProjectTextFields = { name: string; summary?: string; description?: string };
export type ProjectTranslation = { source: ProjectTextFields; es: ProjectTextFields };

export const PROJECT_TRANSLATIONS_ES: Record<string, ProjectTranslation> = {
  // A
  "12384983-58ed-4fba-8769-972a384078e8": {
    source: {
      name: "Rooftop Deck Waterproofing",
      summary: "Rooftop deck waterproofing in progress: wall-base flashing, metal lath and a reinforced cement base coat.",
      description:
        "Rooftop deck waterproofing. The stucco at the base of the walls was cut back, new sheathing was installed, and the joints between the walls and the deck were sealed with flashing membrane. Metal lath was fastened over the deck and a cementitious base coat with fiberglass reinforcement was applied, ready for the finish coating.",
    },
    es: {
      name: "Impermeabilización de terraza en azotea",
      summary: "Impermeabilización de terraza en azotea en proceso: tapajuntas en la base de los muros, malla metálica y capa base de cemento reforzada.",
      description:
        "Impermeabilización de terraza en azotea. Se recortó el estuco en la base de los muros, se instaló entablado nuevo y las juntas entre los muros y la terraza se sellaron con membrana tapajuntas. Se fijó malla metálica sobre la terraza y se aplicó una capa base cementosa reforzada con fibra de vidrio, lista para el recubrimiento final.",
    },
  },
  // B
  "fb281f75-7009-46f9-8322-095b6367eaa7": {
    source: {
      name: "Kitchen Remodel",
      summary: "Kitchen finished with white shaker cabinets, white countertops and a linear mosaic backsplash.",
      description:
        "Kitchen remodel finished with white shaker-style cabinets, white countertops, a linear glass and stone mosaic backsplash and wood-look plank flooring.",
    },
    es: {
      name: "Remodelación de cocina",
      summary: "Cocina terminada con gabinetes blancos estilo shaker, cubiertas blancas y salpicadero de mosaico lineal.",
      description:
        "Remodelación de cocina terminada con gabinetes blancos estilo shaker, cubiertas blancas, salpicadero lineal de mosaico de vidrio y piedra, y piso de tablones con apariencia de madera.",
    },
  },
  // C
  "b5bfc178-7505-45c7-8023-4e3b1f597c2a": {
    source: {
      name: "Walk-In Shower with Large-Format Tile",
      summary: "Walk-in shower with large grey wall tile, a mosaic tile floor and a trimmed curb.",
      description:
        "Walk-in shower tile installation. The shower was finished with large-format grey wall tile, a mosaic tile floor and a tiled curb with metal-look edge trim. Dark trim runs along the top of the wall tile.",
    },
    es: {
      name: "Regadera abierta con azulejo de gran formato",
      summary: "Regadera abierta con azulejo gris de gran formato en las paredes, piso de mosaico y bordillo con perfil en el borde.",
      description:
        "Instalación de azulejo en regadera abierta. La regadera se terminó con azulejo gris de gran formato en las paredes, piso de mosaico y un bordillo de azulejo con perfil de apariencia metálica en el borde. Un remate oscuro recorre la parte superior del azulejo de las paredes.",
    },
  },
  // D
  "1ae87a27-dc42-4287-ba69-bc885fd241eb": {
    source: {
      name: "Walkway Deck Coating",
      summary: "Exterior walkway refinished with a new protective deck coating.",
      description:
        "Exterior walkway deck coating. The walkway surface was refinished with a new protective deck coating for a clean, uniform finish.",
    },
    es: {
      name: "Recubrimiento de pasillo exterior",
      summary: "Pasillo exterior renovado con un nuevo recubrimiento protector para terrazas.",
      description:
        "Recubrimiento de pasillo exterior. La superficie del pasillo se renovó con un nuevo recubrimiento protector para terrazas, para lograr un acabado limpio y uniforme.",
    },
  },
  // E
  "65e4a382-1547-4e1a-98a1-aff65176a6a7": {
    source: {
      name: "Staircase Renovation",
      summary: "Staircase refinished with grey wood-look plank treads and risers, matching nosing, and white baseboard at the landing.",
      description:
        "Staircase renovation. The existing stair surfaces were stripped and prepped, then the treads and risers were finished in grey wood-look plank flooring with matching stair nosing, and white baseboard was installed at the landing.",
    },
    es: {
      name: "Renovación de escalera",
      summary: "Escalera renovada con huellas y contrahuellas de tablón gris con apariencia de madera, narices de escalón a juego, y zoclo blanco en el descanso.",
      description:
        "Renovación de escalera. Se retiró el acabado existente de los escalones y se preparó la superficie; después, las huellas y contrahuellas se terminaron con piso de tablón gris con apariencia de madera y narices de escalón a juego, y se instaló zoclo blanco en el descanso.",
    },
  },
  // F
  "b2ae5a56-7379-4a68-b097-9362e26deb88": {
    source: {
      name: "Shower with Penny-Round Tile",
      summary: "Tiled shower with light grey linear-look wall tile, a penny-round mosaic floor and a recessed niche.",
      description:
        "A tiled shower with light grey linear-look wall tile, a penny-round mosaic floor, a recessed two-shelf niche finished in the same mosaic, and brushed-nickel handheld shower and valve trim.",
    },
    es: {
      name: "Regadera con mosaico redondo tipo penny",
      summary: "Regadera con azulejo de pared gris claro de aspecto lineal, piso de mosaico redondo tipo penny y nicho empotrado.",
      description:
        "Regadera con azulejo de pared gris claro de aspecto lineal, piso de mosaico redondo tipo penny, un nicho empotrado de dos repisas terminado con el mismo mosaico, y regadera de mano y embellecedor de válvula en níquel cepillado.",
    },
  },
  // G
  "b3d13168-ec06-4054-b71c-2defc50ca3a4": {
    source: {
      name: "Modern Kitchen",
      summary: "Kitchen in progress with light grey wood-grain cabinetry, a large island and quartz countertops under a vaulted, beamed ceiling.",
      description:
        "Kitchen remodel featuring flat-panel cabinetry in a light grey wood grain, a large island with a full-height end panel, tall cabinets framing an appliance opening, and quartz countertops, all set under a vaulted, beamed ceiling with a skylight.",
    },
    es: {
      name: "Cocina moderna",
      summary: "Cocina en proceso con gabinetes de veta de madera gris claro, una isla grande y cubiertas de cuarzo bajo un techo abovedado con vigas.",
      description:
        "Remodelación de cocina con gabinetes de panel liso en veta de madera gris claro, una isla grande con panel lateral de altura completa, gabinetes altos que enmarcan el espacio para un electrodoméstico y cubiertas de cuarzo, todo bajo un techo abovedado con vigas y un tragaluz.",
    },
  },
  // H
  "6931bc0e-a537-4399-b661-8ceb4b368174": {
    source: {
      name: "Asphalt Shingle Roof Installation",
      summary: "New underlayment and dark grey architectural shingles with cap shingles and new vent flashing.",
      description:
        "Asphalt shingle roof installation. New underlayment was laid across the roof deck, followed by dark grey architectural shingles, cap shingles along the hip and ridge lines, and new flashing boots at the plumbing vents.",
    },
    es: {
      name: "Instalación de techo de tejas asfálticas",
      summary: "Membrana base nueva y tejas arquitectónicas gris oscuro, con tejas de remate y tapajuntas nuevos en los respiraderos.",
      description:
        "Instalación de techo de tejas asfálticas. Se colocó membrana base nueva sobre toda la cubierta del techo, seguida de tejas arquitectónicas gris oscuro, tejas de remate a lo largo de las limatesas y la cumbrera, y botas tapajuntas nuevas en los respiraderos de plomería.",
    },
  },
  // I
  "92d5bca7-5081-4c10-81e9-144957b5ec9f": {
    source: {
      name: "Balcony Repair and Refinish",
      summary: "Balcony refinish with repaired stucco at the wall base, primed deck boards along the wall and a grey deck coating.",
      description:
        "Balcony repair and refinish. We repaired the stucco along the base of the balcony walls and primed the wall base and the deck boards beside it, then coated the deck in grey and repainted the repaired walls.",
    },
    es: {
      name: "Reparación y renovación de balcón",
      summary: "Renovación de balcón con estuco reparado en la base de los muros, primer en las tablas junto al muro y recubrimiento gris en el piso.",
      description:
        "Reparación y renovación de balcón. Reparamos el estuco a lo largo de la base de los muros del balcón y aplicamos primer en esa zona y en las tablas del piso junto al muro; después aplicamos un recubrimiento gris en el piso y volvimos a pintar los muros reparados.",
    },
  },
  // J
  "e5913e4f-f70e-4c58-a93c-1b3dbc4df8b4": {
    source: {
      name: "Kitchen Refresh",
      summary: "Oak cabinets painted white with black hardware, plus new countertops, a marble-look backsplash, range hood, sink and faucet.",
      description:
        "Kitchen refresh that kept the existing cabinet boxes and transformed the space. The oak cabinets and peninsula paneling were painted bright white and fitted with matte black hardware, the tiled countertops were replaced with new countertops, and a marble-look linear backsplash, stainless range hood, and new sink and pull-down faucet were installed.",
    },
    es: {
      name: "Actualización de cocina",
      summary: "Gabinetes de roble pintados de blanco con herrajes negros, además de cubiertas nuevas, salpicadero con apariencia de mármol, campana, fregadero y llave.",
      description:
        "Actualización de cocina que conservó la estructura de los gabinetes existentes y transformó el espacio. Los gabinetes de roble y los paneles de la península se pintaron de blanco brillante y se les colocaron herrajes negro mate; las cubiertas de azulejo se reemplazaron por cubiertas nuevas, y se instalaron un salpicadero lineal con apariencia de mármol, una campana de acero inoxidable, y un fregadero y una llave extraíble nuevos.",
    },
  },
  // K
  "62e31452-cf10-48a8-8ef3-bf2a7d2a27d1": {
    source: {
      name: "Exterior Window and Door Replacement",
      summary: "New tan-framed sliding patio door and sliding window, plus a new white half-lite exterior door.",
      description:
        "Exterior window and door replacement: a new sliding patio door and a sliding window with tan frames, plus a new white half-lite exterior door with a new frame, all set into the existing stucco walls.",
    },
    es: {
      name: "Reemplazo de ventana y puertas exteriores",
      summary: "Nueva puerta corrediza de patio y ventana corrediza con marcos color tostado, además de una nueva puerta exterior blanca con media vidriera.",
      description:
        "Reemplazo de ventana y puertas exteriores: una puerta corrediza de patio y una ventana corrediza nuevas con marcos color tostado, además de una nueva puerta exterior blanca con media vidriera y marco nuevo, todo instalado en los muros de estuco existentes.",
    },
  },
  // L
  "855b943e-665e-45f4-b220-61b1d48983af": {
    source: {
      name: "Shower Rebuild with Marble-Look Tile",
      summary: "Shower rebuilt from the studs out with waterproof backerboard, a mortar pan, marble-look wall tile and a hexagon mosaic floor.",
      description:
        "Shower rebuild from the studs out. We installed waterproof tile backerboard, sealed the walls and seams, built a sloped mortar shower pan, then finished with large marble-look wall tile, a white hexagon mosaic floor and a tiled curb with metal edge trim.",
    },
    es: {
      name: "Reconstrucción de regadera con azulejo con apariencia de mármol",
      summary: "Regadera reconstruida desde la estructura, con tablero de respaldo impermeable, base de mortero, azulejo de pared con apariencia de mármol y piso de mosaico hexagonal.",
      description:
        "Reconstrucción de regadera desde la estructura. Instalamos tablero de respaldo impermeable para azulejo, sellamos las paredes y las uniones, construimos una base de regadera de mortero con pendiente y terminamos con azulejo grande de pared con apariencia de mármol, piso de mosaico hexagonal blanco y un bordillo de azulejo con perfil metálico en el borde.",
    },
  },
  // M
  "c27ae989-7b7f-4acd-bb49-a4bf46285c5e": {
    source: {
      name: "Walkway and Landing Resurfacing",
      summary: "Walkways and stair landings resurfaced with a new cement topping and finished with a blue-grey deck coating.",
      description:
        "Walkway and stair landing resurfacing for a multi-unit building. We applied a new cement topping across the walkways and landings, then a base coat and a blue-grey deck coating for a clean, uniform finish.",
    },
    es: {
      name: "Renovación de superficie de pasillos y descansos",
      summary: "Pasillos y descansos de escalera con una nueva capa de cemento, terminados con un recubrimiento para terrazas gris azulado.",
      description:
        "Renovación de superficie de pasillos y descansos de escalera en un edificio de varias unidades. Aplicamos una nueva capa de cemento en los pasillos y descansos, y después una capa base y un recubrimiento para terrazas gris azulado para lograr un acabado limpio y uniforme.",
    },
  },
  // N
  "e647cb73-9183-4b0c-a2cc-1fff688ef1fc": {
    source: {
      name: "Kitchen Countertop Replacement",
      summary: "New speckled countertops with backsplashes, including an L-shaped run with a raised bar top.",
      description:
        "Kitchen countertop replacement: new speckled countertops with backsplashes, including an L-shaped run with a raised bar top, fitted around a double-bowl stainless sink and faucet.",
    },
    es: {
      name: "Reemplazo de cubiertas de cocina",
      summary: "Cubiertas nuevas moteadas con salpicaderos, incluido un tramo en forma de L con barra elevada.",
      description:
        "Reemplazo de cubiertas de cocina: cubiertas nuevas moteadas con salpicaderos, incluido un tramo en forma de L con barra elevada, ajustadas alrededor de un fregadero doble de acero inoxidable y su llave.",
    },
  },
  // O
  "04342bce-3cf0-4b8f-aa5b-b23695af0e92": {
    source: {
      name: "Corner Shower Rebuild",
      summary: "Corner shower rebuilt with a new angled curb, waterproofed pan, marble-look tile floor and white wall panels with corner shelves.",
      description:
        "Corner shower rebuild. With the walls opened up, we framed a new angled curb, waterproofed the shower pan, tiled the floor and curb in marble-look tile, and finished the walls with white shower panels with built-in corner shelves.",
    },
    es: {
      name: "Reconstrucción de regadera esquinera",
      summary: "Regadera esquinera reconstruida con nuevo bordillo en ángulo, base impermeabilizada, piso de azulejo con apariencia de mármol y paneles de pared blancos con repisas esquineras.",
      description:
        "Reconstrucción de regadera esquinera. Con las paredes abiertas, armamos un nuevo bordillo en ángulo, impermeabilizamos la base de la regadera, colocamos azulejo con apariencia de mármol en el piso y el bordillo, y terminamos las paredes con paneles blancos para regadera con repisas esquineras integradas.",
    },
  },
};
