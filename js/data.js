/**
 * Configuración central y datos de "Punto Criollo — Restaurante Campestre".
 * Fuente única de verdad para marca, ubicación, horarios, carta y reservas.
 */
window.RESTAURANT_DATA = {
  brand: {
    name: "Punto Criollo",
    subtitle: "Restaurante Campestre",
    tagline: "Los mejores platos, el mejor sabor y la mejor experiencia, solo aquí en Punto Criollo.",
    shortDescription:
      "Cocina criolla norteña, ceviches frescos y especiales de chancho en ambiente campestre en Pampa La Victoria, Sector La Cría.",
    phone: "+51 992 522 576",
    phoneDisplay: "992 522 576",
    phoneRaw: "51992522576",
    whatsapp: "51992522576",
    email: "puntocriollo.restcampestre@gmail.com",
    instagram: "@puntocriollo.restaurant",
    instagramUrl: "https://www.instagram.com/puntocriollo.restaurant/",
    facebookLabel: "Punto Criollo Restaurante Campestre",
    facebookUrl: "https://www.facebook.com/restaurantecampestrepuntocriollo",
    reservationPrefix: "PC",
    rating: "4.1",
    reviewCount: 17,
  },

  legal: {
    businessName: "Punto Criollo Restaurante Campestre S.A.C.",
    ruc: "",
    claimsEndpoint: "",
  },

  integrations: {
    reviewsApiUrl: "",
  },

  location: {
    addressLine1: "Pampa La Victoria Anx. La Cría Mza. A Lote S/N",
    district: "Sector La Cría, Pátapo — Chiclayo",
    city: "Lambayeque, Perú",
    reference: "Frente al Grifo Petroperú, Sector La Cría.",
    parking: "Amplio estacionamiento campestre gratuito dentro del local.",
    transit: "Acceso directo por la ruta Chiclayo – Pátapo – La Cría, frente al Grifo Petroperú.",
    lat: -6.7351974,
    lng: -79.5401851,
    googleMapsUrl: "https://maps.app.goo.gl/j6wVV4BLw4PUnVQN6",
    wazeUrl: "https://waze.com/ul?ll=-6.7351974,-79.5401851&navigate=yes",
  },

  // Días según Date.getDay(): 0 = Domingo ... 6 = Sábado
  // Atención continua de 9:00 a. m. a 7:00 p. m. todos los días
  schedule: [
    { dayIndex: 1, day: "Lunes", open: "09:00", close: "19:00", label: "09:00 – 19:00", closed: false },
    { dayIndex: 2, day: "Martes", open: "09:00", close: "19:00", label: "09:00 – 19:00", closed: false },
    { dayIndex: 3, day: "Miércoles", open: "09:00", close: "19:00", label: "09:00 – 19:00", closed: false },
    { dayIndex: 4, day: "Jueves", open: "09:00", close: "19:00", label: "09:00 – 19:00", closed: false },
    { dayIndex: 5, day: "Viernes", open: "09:00", close: "19:00", label: "09:00 – 19:00", closed: false },
    { dayIndex: 6, day: "Sábado", open: "09:00", close: "19:00", label: "09:00 – 19:00", closed: false },
    { dayIndex: 0, day: "Domingo", open: "09:00", close: "19:00", label: "09:00 – 19:00", closed: false },
  ],

  // Excepciones por feriados o fechas especiales (formato YYYY-MM-DD)
  specialDates: [
    // Ejemplo: { date: "2026-12-25", open: "10:00", close: "18:00", label: "Navidad: 10:00 – 18:00", closed: false },
  ],

  menuCategories: [
    { id: "ceviches", label: "Ceviches" },
    { id: "pescados", label: "Pescados" },
    { id: "criollos", label: "Platos Criollos" },
    { id: "especiales", label: "Especiales" },
    { id: "duos", label: "Dúos y Tríos" },
    { id: "guarniciones", label: "Guarniciones" },
    { id: "bebidas", label: "Bebidas & Barra" },
  ],

  menuItems: [
    // CEVICHES
    {
      id: "ceviche-tollo",
      category: "ceviches",
      name: "Ceviche de Tollo",
      description:
        "Clásico norteño de tollo fresco en limón sutil, ají limo, cebolla roja, camote glaseado, choclo y zarandaja.",
      prices: [
        { label: "Personal", amount: 30 },
        { label: "Doble", amount: 55 },
        { label: "Familiar", amount: 85 },
      ],
      tags: ["chef", "compartir"],
      allergens: "Pescado",
      image: "assets/images/dish-ceviche.jpg",
      imageWebp: "assets/images/dish-ceviche-480w.webp",
      imageAvif: "assets/images/dish-ceviche-480w.avif",
    },
    {
      id: "ceviche-mixto",
      category: "ceviches",
      name: "Ceviche Mixto",
      description:
        "Pesca fresca del día combinada con mariscos selectos, leche de tigre aromática y guarniciones tradicionales.",
      prices: [
        { label: "Personal", amount: 35 },
        { label: "Doble", amount: 65 },
        { label: "Familiar", amount: 100 },
      ],
      tags: ["compartir"],
      allergens: "Pescado, Mariscos",
    },
    {
      id: "leche-de-tigre",
      category: "ceviches",
      name: "Leche de Tigre",
      description:
        "Concentrado frío de ceviche con trozos de pescado fresco, chicharrón crocante, choclo y canchita serrana.",
      prices: [{ label: "Personal", amount: 25 }],
      tags: [],
      allergens: "Pescado",
    },
    {
      id: "ronda-marina",
      category: "ceviches",
      name: "Ronda Marina",
      description:
        "Ceviche de tollo, chicharrón de pescado, leche de tigre y arroz con mariscos. Ideal para disfrutar en grupo.",
      prices: [{ label: "Fuente", amount: 100 }],
      tags: ["chef", "compartir"],
      allergens: "Pescado, Mariscos",
    },

    // PESCADOS
    {
      id: "parihuela",
      category: "pescados",
      name: "Parihuela",
      description:
        "Sustanciosa sopa marina norteña con pescado entero, mariscos surtidos y fondo concentrado de ajíes criollos.",
      prices: [
        { label: "Personal", amount: 50 },
        { label: "Doble", amount: 95 },
      ],
      tags: ["chef", "compartir"],
      allergens: "Pescado, Mariscos",
    },
    {
      id: "sudado-cabrilla",
      category: "pescados",
      name: "Sudado de Cabrilla",
      description:
        "Cabrilla fresca cocida a fuego lento en chicha de jora, tomate, cebolla y culantro, servida con yuca sancochada.",
      prices: [
        { label: "Personal", amount: 45 },
        { label: "Doble", amount: 85 },
      ],
      tags: ["compartir"],
      allergens: "Pescado",
    },
    {
      id: "tilapia-frita",
      category: "pescados",
      name: "Tilapia Frita",
      description:
        "Dorada y crocante por fuera, jugosa por dentro, acompañada de arroz, yucas o papas y sarsa criolla.",
      prices: [{ label: "Personal", amount: 35 }],
      tags: [],
      allergens: "Pescado",
    },
    {
      id: "chicharron-pota",
      category: "pescados",
      name: "Chicharrón de Pota",
      description:
        "Bastones de pota marinados y fritos al punto crocante con yuca dorada, sarsa criolla y tártara de la casa.",
      prices: [{ label: "Personal", amount: 35 }],
      tags: [],
      allergens: "Moluscos",
    },
    {
      id: "chicharron-pescado",
      category: "pescados",
      name: "Chicharrón de Pescado",
      description:
        "Trozos selectos de pescado arrebozado y crocante con yucas fritas, sarsa criolla y crema tártara.",
      prices: [{ label: "Personal", amount: 35 }],
      tags: [],
      allergens: "Pescado",
    },
    {
      id: "arroz-con-mariscos",
      category: "pescados",
      name: "Arroz con Mariscos",
      description:
        "Arroz cremoso salteado al wok con mixtura de mariscos, aderezo de ají panca y toque de culantro.",
      prices: [{ label: "Personal", amount: 38 }],
      tags: [],
      allergens: "Mariscos",
    },

    // PLATOS CRIOLLOS
    {
      id: "arroz-con-pato",
      category: "criollos",
      name: "Arroz con Pato",
      description:
        "Receta tradicional lambayecana con presa dorada, arroz graneado al culantro, chicha de jora, zapallo loche y sarsa.",
      prices: [{ label: "Personal", amount: 35 }],
      tags: ["chef"],
      allergens: "Consultar en mesa",
    },
    {
      id: "cabrito",
      category: "criollos",
      name: "Cabrito",
      description:
        "Tierno cabrito norteño macerado en chicha de jora y loche, servido con arroz, frejoles y yuca.",
      prices: [{ label: "Personal", amount: 35 }],
      tags: ["chef"],
      allergens: "Consultar en mesa",
    },
    {
      id: "ronda-criolla",
      category: "criollos",
      name: "Ronda Criolla",
      description:
        "Arroz con pato, cabrito, chicharrón de chancho y cecina. La combinación perfecta para compartir en familia.",
      prices: [{ label: "Fuente", amount: 90 }],
      tags: ["chef", "compartir"],
      allergens: "Consultar en mesa",
    },
    {
      id: "lomo-saltado",
      category: "criollos",
      name: "Lomo Saltado",
      description:
        "Trozos de carne flambeados al wok con cebolla, tomate, sillao, papas fritas doradas y arroz.",
      prices: [{ label: "Personal", amount: 38 }],
      tags: [],
      allergens: "Soya",
      image: "assets/images/dish-steak.jpg",
      imageWebp: "assets/images/dish-steak-480w.webp",
      imageAvif: "assets/images/dish-steak-480w.avif",
    },
    {
      id: "caldo-de-gallina",
      category: "criollos",
      name: "Caldo de Gallina",
      description:
        "Caldo concentrado de gallina criolla con fideos, papa amarilla, huevo sancochado, cebolla china y limón.",
      prices: [{ label: "Personal", amount: 20 }],
      tags: [],
      allergens: "Gluten, Huevo",
    },
    {
      id: "milanesa-pollo",
      category: "criollos",
      name: "Milanesa de Pollo",
      description:
        "Pechuga empanizada dorada al momento, servida con arroz, papas fritas y ensalada fresca.",
      prices: [{ label: "Personal", amount: 22 }],
      tags: [],
      allergens: "Gluten, Huevo",
    },
    {
      id: "pollo-plancha",
      category: "criollos",
      name: "Pollo a la Plancha",
      description:
        "Filete de pechuga sazonado con finas hierbas a la plancha, acompañado de guarnición clásica.",
      prices: [{ label: "Personal", amount: 22 }],
      tags: [],
      allergens: "Consultar en mesa",
    },
    {
      id: "chicharron-pollo",
      category: "criollos",
      name: "Chicharrón de Pollo",
      description:
        "Bocados crujientes de pollo marinados al estilo criollo con papas fritas y cremas de la casa.",
      prices: [{ label: "Personal", amount: 22 }],
      tags: [],
      allergens: "Consultar en mesa",
    },
    {
      id: "pollo-broaster",
      category: "criollos",
      name: "Pollo Broaster",
      description:
        "Presa crocante al estilo broaster acompañada de papas fritas y ensalada fresca.",
      prices: [{ label: "Personal", amount: 22 }],
      tags: [],
      allergens: "Gluten",
    },
    {
      id: "alitas-bbq",
      category: "criollos",
      name: "Alitas BBQ",
      description:
        "Alitas doradas bañadas en salsa barbacoa ahumada con papas fritas.",
      prices: [{ label: "Personal", amount: 22 }],
      tags: [],
      allergens: "Consultar en mesa",
    },
    {
      id: "alitas-acevichadas",
      category: "criollos",
      name: "Alitas Acevichadas",
      description:
        "Alitas crocantes glaseadas en nuestra salsa acevichada de la casa con toque de ají limo.",
      prices: [{ label: "Personal", amount: 22 }],
      tags: [],
      allergens: "Pescado",
    },
    {
      id: "alitas-bufalos",
      category: "criollos",
      name: "Alitas Búfalos",
      description:
        "Alitas picantes estilo búfalo servidas con papas fritas doradas.",
      prices: [{ label: "Personal", amount: 22 }],
      tags: [],
      allergens: "Consultar en mesa",
    },

    // ESPECIALES
    {
      id: "chicharron-chancho",
      category: "especiales",
      name: "Chicharrón de Chancho",
      description:
        "Nuestro clásico de La Cría: chancho dorado y crocante servido con mote, camote frito y sarsa criolla.",
      prices: [
        { label: "Personal", amount: 16 },
        { label: "Doble", amount: 30 },
        { label: "Familiar", amount: 50 },
      ],
      tags: ["chef", "compartir"],
      allergens: "Libre de alérgenos mayores",
    },
    {
      id: "carne-seca",
      category: "especiales",
      name: "Carne Seca",
      description:
        "Tradicional carne seca norteña deshilachada y sazonada al estilo campestre con yucas y sarsa.",
      prices: [
        { label: "Personal", amount: 38 },
        { label: "Doble", amount: 72 },
        { label: "Familiar", amount: 100 },
      ],
      tags: ["chef", "compartir"],
      allergens: "Libre de alérgenos mayores",
    },
    {
      id: "cecina",
      category: "especiales",
      name: "Cecina",
      description:
        "Láminas doradas de cecina artesanal con sabor ahumado, acompañadas de yucas o mote y sarsa criolla.",
      prices: [
        { label: "Personal", amount: 18 },
        { label: "Doble", amount: 34 },
        { label: "Familiar", amount: 50 },
      ],
      tags: ["compartir"],
      allergens: "Libre de alérgenos mayores",
    },
    {
      id: "pellejito-sarsa",
      category: "especiales",
      name: "Pellejito Sarsa",
      description:
        "Pellejito de chancho crujiente marinado con sarsa criolla fresca, limón y ají limo.",
      prices: [
        { label: "Personal", amount: 20 },
        { label: "Doble", amount: 40 },
        { label: "Familiar", amount: 60 },
      ],
      tags: ["compartir"],
      allergens: "Libre de alérgenos mayores",
    },
    {
      id: "cuy-frito",
      category: "especiales",
      name: "Cuy Frito",
      description:
        "Cuy entero dorado al punto crocante con guarnición tradicional de papa, mote y ají de la casa.",
      prices: [{ label: "Personal", amount: 80 }],
      tags: ["chef"],
      allergens: "Libre de alérgenos mayores",
    },

    // DÚOS Y TRÍOS
    {
      id: "duo-pellejito-cecina",
      category: "duos",
      name: "Dúo Pellejito + Cecina",
      description:
        "Combinación campestre de pellejito crocante en sarsa y cecina dorada, ideal para compartir.",
      prices: [{ label: "Dúo", amount: 50 }],
      tags: ["compartir"],
      allergens: "Libre de alérgenos mayores",
    },
    {
      id: "duo-pellejito-carne-seca",
      category: "duos",
      name: "Dúo Pellejito + Carne Seca",
      description:
        "Pellejito en sarsa norteña acompañado de nuestra especialidad de carne seca tradicional.",
      prices: [{ label: "Dúo", amount: 55 }],
      tags: ["chef", "compartir"],
      allergens: "Libre de alérgenos mayores",
    },
    {
      id: "duo-ceviche-pota",
      category: "duos",
      name: "Ceviche de Tollo + Chicharrón de Pota",
      description:
        "Dúo marino clásico que une la frescura del ceviche de tollo con el crocante chicharrón de pota.",
      prices: [{ label: "Dúo", amount: 55 }],
      tags: ["compartir"],
      allergens: "Pescado, Moluscos",
    },
    {
      id: "duo-arroz-mariscos-ceviche",
      category: "duos",
      name: "Arroz con Mariscos + Ceviche de Tollo",
      description:
        "Lo mejor del mar en un solo plato: arroz cremoso con mariscos junto a ceviche fresco de tollo.",
      prices: [{ label: "Dúo", amount: 60 }],
      tags: ["chef", "compartir"],
      allergens: "Pescado, Mariscos",
    },

    // GUARNICIONES
    {
      id: "porcion-camote",
      category: "guarniciones",
      name: "Porción de Camote",
      description: "Rodajas de camote dulce frito o glaseado para acompañar tus platos.",
      prices: [{ label: "Porción", amount: 7 }],
      tags: [],
      allergens: "Libre de alérgenos mayores",
    },
    {
      id: "porcion-arroz",
      category: "guarniciones",
      name: "Porción de Arroz",
      description: "Arroz blanco graneado recién hecho.",
      prices: [{ label: "Porción", amount: 8 }],
      tags: [],
      allergens: "Libre de alérgenos mayores",
    },
    {
      id: "porcion-yuca",
      category: "guarniciones",
      name: "Yuca (Frita o Sancochada)",
      description: "Bastones de yuca amarilla dorada y crujiente o sancochada al natural.",
      prices: [{ label: "Porción", amount: 10 }],
      tags: [],
      allergens: "Libre de alérgenos mayores",
    },
    {
      id: "porcion-papas",
      category: "guarniciones",
      name: "Porción de Papas Fritas",
      description: "Papas fritas doradas y crocantes al momento.",
      prices: [{ label: "Porción", amount: 10 }],
      tags: [],
      allergens: "Libre de alérgenos mayores",
    },

    // BEBIDAS & BARRA
    {
      id: "limonada-maracuya-frozen",
      category: "bebidas",
      name: "Limonada / Maracuyá Frozen",
      description: "Refrescante jarra frozen preparada al momento con fruta natural.",
      prices: [{ label: "Jarra", amount: 18 }],
      tags: ["chef"],
      allergens: "Libre de alérgenos mayores",
      image: "assets/images/cocktail-terrace.jpg",
      imageWebp: "assets/images/cocktail-terrace-480w.webp",
      imageAvif: "assets/images/cocktail-terrace-480w.avif",
    },
    {
      id: "chicha-de-jora",
      category: "bebidas",
      name: "Chicha de Jora",
      description: "Auténtica chicha de jora lambayecana, fermento artesanal ideal para platos norteños.",
      prices: [{ label: "Jarra", amount: 12 }],
      tags: ["chef"],
      allergens: "Libre de alérgenos mayores",
    },
    {
      id: "chicha-morada",
      category: "bebidas",
      name: "Chicha Morada",
      description: "Preparada en casa con maíz morado, piña, manzana, canela, clavo y limón sutil.",
      prices: [{ label: "Jarra", amount: 15 }],
      tags: [],
      allergens: "Libre de alérgenos mayores",
    },
    {
      id: "jarra-maracuya",
      category: "bebidas",
      name: "Jarra de Maracuyá",
      description: "Jugo natural de maracuyá bien helado para compartir en mesa.",
      prices: [{ label: "Jarra", amount: 15 }],
      tags: [],
      allergens: "Libre de alérgenos mayores",
    },
    {
      id: "gaseosas-grandes",
      category: "bebidas",
      name: "Inca Kola / Coca-Cola (Familiares)",
      description: "Presentaciones para mesa en botella helada.",
      prices: [
        { label: "3 L", amount: 18 },
        { label: "2 ¼ L", amount: 15 },
        { label: "1 ½ L", amount: 10 },
      ],
      tags: ["compartir"],
      allergens: "Libre de alérgenos mayores",
    },
    {
      id: "gaseosas-personales",
      category: "bebidas",
      name: "Inca Kola / Coca-Cola (1 L y 600 ml)",
      description: "Opciones medianas y personales bien frías.",
      prices: [
        { label: "1 L", amount: 8 },
        { label: "600 ml", amount: 4 },
      ],
      tags: [],
      allergens: "Libre de alérgenos mayores",
    },
    {
      id: "barra-cervezas",
      category: "bebidas",
      name: "Cervezas Heladas (Carta de Barra)",
      description:
        "Pilsen Callao, Cristal, Cusqueña Dorada, Negra o Trigo en botella o balde bien helado. Carta abierta sujeta a disponibilidad del día.",
      priceText: "Consultar en barra",
      barInquiry: true,
      tags: ["compartir"],
      allergens: "Cebada / Gluten",
    },
    {
      id: "barra-cocteles",
      category: "bebidas",
      name: "Chilcanos & Cócteles de Barra (Carta Abierta)",
      description:
        "Chilcano clásico o de maracuyá, Pisco Sour, Cuba Libre y preparados refrescantes al instante en barra.",
      priceText: "Consultar en barra",
      barInquiry: true,
      tags: ["chef"],
      allergens: "Consultar según cóctel",
    },
    {
      id: "barra-macerados",
      category: "bebidas",
      name: "Macerados & Bebidas de Temporada (Carta Abierta)",
      description:
        "Macerados norteños, rondas de brindis y bebidas especiales disponibles directamente en barra.",
      priceText: "Consultar en barra",
      barInquiry: true,
      tags: [],
      allergens: "Consultar en barra",
    },
  ],

  zones: [
    {
      id: "salon",
      name: "Salón Campestre Principal",
      desc: "Amplio salón ventilado y techado, ideal para disfrutar en familia.",
    },
    {
      id: "jardin",
      name: "Área Verde & Aire Libre",
      desc: "Mesas rodeadas de naturaleza campestre para almuerzos relajados.",
    },
    {
      id: "glorieta",
      name: "Glorietas Familiares",
      desc: "Espacios acogedores bajo sombra para grupos y rondas criollas.",
    },
    {
      id: "eventos",
      name: "Zona de Celebraciones",
      desc: "Cumpleaños, reuniones familiares y almuerzos grupales.",
    },
  ],

  // Turnos alineados al horario oficial: 09:00 a 19:00 todos los días
  timeSlots: {
    manana: [
      { time: "09:00", status: "available" },
      { time: "10:00", status: "available" },
      { time: "11:00", status: "available" },
    ],
    almuerzo: [
      { time: "12:00", status: "available" },
      { time: "12:30", status: "available" },
      { time: "13:00", status: "limited" },
      { time: "13:30", status: "limited" },
      { time: "14:00", status: "limited" },
      { time: "14:30", status: "available" },
      { time: "15:00", status: "available" },
    ],
    tarde: [
      { time: "16:00", status: "available" },
      { time: "17:00", status: "available" },
      { time: "18:00", status: "available" },
    ],
  },

  // Reseñas reales tomadas de la ficha pública de Google Maps (https://maps.app.goo.gl/j6wVV4BLw4PUnVQN6)
  reviews: [
    {
      author: "Larcery Díaz Barrantes",
      role: "Local Guide · Almuerzo en el local",
      rating: 4,
      text: "Buen ambiente, lindo lugar. Hay una buena piscina y canchita de fulbito excelente.",
      date: "Google Maps · Hace 2 años",
    },
    {
      author: "Segundo Coronel moreno",
      role: "Cliente verificado · Google Maps",
      rating: 5,
      text: "Se come rico y el medio ambiente es saludable y la zona es tranquila.",
      date: "Google Maps · Hace 2 años",
    },
    {
      author: "Walter CONDOR S.",
      role: "Local Guide · Google Maps",
      rating: 5,
      text: "Excelente, los recomiendo.",
      date: "Google Maps · Hace 1 mes",
    },
  ],

  faqs: [
    {
      q: "¿Cuál es su horario de atención?",
      a: "Atendemos todos los días de la semana (de lunes a domingo, incluidos feriados) en horario corrido de 9:00 a. m. a 7:00 p. m.",
    },
    {
      q: "¿Cómo llego a Punto Criollo?",
      a: "Estamos en Pampa La Victoria, Anexo La Cría Mza. A Lote S/N (Sector La Cría, distrito de Pátapo), justo frente al Grifo Petroperú. Contamos con amplio estacionamiento.",
    },
    {
      q: "¿Cómo confirmo una reserva de mesa o grupo familiar?",
      a: "Completa el formulario de reservas en esta página y te enviaremos de inmediato por WhatsApp al 992 522 576 con tu código de confirmación y todos los detalles de tu mesa.",
    },
    {
      q: "¿Tienen presentaciones para compartir en familia?",
      a: "Sí. Nuestros ceviches, pescados y especiales (chicharrón de chancho, carne seca, cecina, pellejito) están disponibles en porción Personal, Doble y Familiar, además de la Ronda Criolla y la Ronda Marina.",
    },
    {
      q: "¿Cómo funciona la carta de la barra?",
      a: "Nuestra barra permanece abierta durante toda la jornada con cervezas, bebidas heladas y opciones de temporada. Puedes consultar la disponibilidad del día directamente en barra o escribiéndonos por WhatsApp.",
    },
  ],
};
