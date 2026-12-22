/**
 * Presentation data for GlowNest Landing Page
 *
 * All content is local, strictly scoped, and easily editable.
 * No external APIs, databases, or mock authentication services are used.
 */

export const HERO_DATA = {
  headline: "Your Personalized Care & Style Companion",
  supportingText: "Discover products and clothing recommendations tailored to your preferences.",
  visualItems: [
    {
      id: "hero-skin",
      title: "Skin Care",
      subtitle: "Hydration & botanical balance",
      image: "/assets/hero-skincare.jpg",
      alt: "Glass serum bottle with dropper and fresh botanical lavender blossoms on sandstone"
    },
    {
      id: "hero-hair",
      title: "Hair Care",
      subtitle: "Scalp vitality & nutrient oils",
      image: "/assets/hero-haircare.jpg",
      alt: "Amber bottle of revitalizing scalp and hair oil with a wooden comb on natural stone"
    },
    {
      id: "hero-body",
      title: "Body Care",
      subtitle: "Nourishing moisture & gentle repair",
      image: "/assets/hero-bodycare.jpg",
      alt: "Lavender and oat body cream in amber jars with natural linen towel"
    }
  ]
};

export const ABOUT_SLIDES = [
  {
    id: "about-glownest",
    tabLabel: "About GlowNest",
    title: "About GlowNest",
    copy: "GlowNest brings skin, hair, and body-care guidance together in one place. It is designed to help you explore care routines and product recommendations based on your needs and preferences.",
    image: "/assets/about-glownest.jpg",
    alt: "Organized minimalist shelf displaying botanical cleanser, toner, face cream, and body balm",
    highlights: [
      "Unified routines for skin, hair, and body in one cohesive dashboard",
      "Tailored recommendations respecting your personal sensitivities",
      "Mindful ingredient focus designed around everyday wellness"
    ]
  },
  {
    id: "how-glownest-works",
    tabLabel: "How GlowNest Works",
    title: "How GlowNest Works",
    lead: "A guided, thoughtful pathway to daily self-care rituals designed specifically for you.",
    steps: [
      {
        number: "01",
        title: "Share your preferences",
        description: "Share your skin, hair, or body-care concerns and preferences."
      },
      {
        number: "02",
        title: "Explore tailored guidance",
        description: "Explore personalized care guidance and routines."
      },
      {
        number: "03",
        title: "Discover matching products",
        description: "Discover products that match your needs and budget."
      }
    ],
    image: "/assets/about-howitworks.jpg",
    alt: "Flat-lay showing personal-care consultation notes, botanical ingredients, and serum pipette"
  }
];

export const BRANDS_DATA = [
  { id: "beardo", label: "Beardo", image: "/assets/brands/beardo.jpg" },
  { id: "bellavita", label: "Bella Vita", image: "/assets/brands/bellavita.jpg" },
  { id: "bombay-shaving-company", label: "Bombay Shaving Company", image: "/assets/brands/bombay-shaving-company.jpg" },
  { id: "cetaphil", label: "Cetaphil", image: "/assets/brands/cetaphil.jpg" },
  { id: "deconstruct", label: "Deconstruct", image: "/assets/brands/deconstruct.jpg" },
  { id: "dermatouch", label: "Dermatouch", image: "/assets/brands/dermatouch.jpg" },
  { id: "dot-key", label: "Dot & Key", image: "/assets/brands/dot-key.jpg" },
  { id: "dr-rashel", label: "Dr. Rashel", image: "/assets/brands/dr-rashel.jpg" },
  { id: "forest-essentials", label: "Forest Essentials", image: "/assets/brands/forest-essentials.jpg" },
  { id: "foxtale", label: "Foxtale", image: "/assets/brands/foxtale.jpg" },
  { id: "garnier", label: "Garnier", image: "/assets/brands/garnier.jpg" },
  { id: "ghar-soaps", label: "Ghar Soaps", image: "/assets/brands/ghar-soaps.jpg" },
  { id: "himalaya", label: "Himalaya", image: "/assets/brands/himalaya.jpg" },
  { id: "joy", label: "Joy", image: "/assets/brands/joy.jpg" },
  { id: "lakme", label: "Lakmé", image: "/assets/brands/lakme.jpg" },
  { id: "m-caffeine", label: "mCaffeine", image: "/assets/brands/m-caffeine.jpg" },
  { id: "mamaearth", label: "Mamaearth", image: "/assets/brands/mamaearth.jpg" },
  { id: "minimalist", label: "Minimalist", image: "/assets/brands/minimalist.jpg" },
  { id: "nivea", label: "Nivea", image: "/assets/brands/nivea.jpg" },
  { id: "patanjali", label: "Patanjali", image: "/assets/brands/patanjali.jpg" },
  { id: "pilgrim", label: "Pilgrim", image: "/assets/brands/pilgrim.jpg" },
  { id: "plix", label: "Plix", image: "/assets/brands/plix.jpg" },
  { id: "plum", label: "Plum", image: "/assets/brands/plum.jpg" },
  { id: "pond-s", label: "Pond's", image: "/assets/brands/pond-s.jpg" },
  { id: "reginald-men", label: "Reginald Men", image: "/assets/brands/reginald-men.jpg" },
  { id: "simple", label: "Simple", image: "/assets/brands/simple.jpg" },
  { id: "the-man-company", label: "The Man Company", image: "/assets/brands/the-man-company.jpg" },
  { id: "vaseline", label: "Vaseline", image: "/assets/brands/vaseline.jpg" },
  { id: "vlcc", label: "VLCC", image: "/assets/brands/vlcc.jpg" },
  { id: "wow", label: "WOW", image: "/assets/brands/wow.jpg" }
];

export const PRODUCTS_DATA = [
  {
    id: "face-care",
    title: "Face Care",
    route: "/products/face-care",
    description: "Explore products suited to your skin-care needs and preferences.",
    image: "/assets/product-skincare.jpg",
    alt: "Cleanser, rosewater toner, and hyaluronic serum on sandstone plinths"
  },
  {
    id: "hair-care",
    title: "Hair Care",
    route: "/products/hair-care",
    description: "Discover products for your hair and scalp-care routine.",
    image: "/assets/product-haircare.jpg",
    alt: "Rosemary scalp tonic, hair oil bottle, and peptide strengthening shampoo on wood tray"
  },
  {
    id: "body-care",
    title: "Body Care",
    route: "/products/body-care",
    description: "Find products for your everyday body-care routine.",
    image: "/assets/product-bodycare.jpg",
    alt: "Botanical body wash dispenser, shea body cream jar, and calming body oil on linen cloth"
  }
];

export const CLOTHING_DATA = {
  sectionTitle: "Clothing",
  badge: "Coming Soon",
  headline: "Preview your style before you try it on.",
  description: "A planned virtual try-on experience where you can enter your age, weight, gender, height, and clothing size, then upload a garment image to generate a personalized model preview.",
  qualification: "Visual previews would estimate appearance and fit. Exact sizing and fit cannot be guaranteed from these inputs alone.",
  plannedInputs: [
    { label: "Age", helper: "Years" },
    { label: "Weight", helper: "kg / lbs" },
    { label: "Gender", helper: "Identity" },
    { label: "Height", helper: "cm / ft" },
    { label: "Clothing size, such as XL", helper: "Sizing standard" },
    { label: "Garment image", helper: "Front-facing photo" }
  ],
  image: "/assets/clothing-preview.jpg",
  alt: "Linen studio wrap dress displayed on a tailoring mannequin in an airy fashion atelier"
};
