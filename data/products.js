const products = [
  {
    id: 101,
    sku: "DRF-W-SWT-101",
    name: "Red Floral Cropped Sweatshirt",
    collection: "Women's",
    category: "Sweatshirts",
    garmentType: "sweatshirt",
    price: 78.0,
    rating: 4.9,
    reviews: 124,
    availability: "In Stock",
    sizes: ["XS", "S", "M", "L", "XL"],
    defaultSize: "M",
    colors: [
      { name: "Crimson Red", hex: "#9E1B1B" },
    ],
    image: "/images/products/red-floral-sweatshirt.jpg",
    gallery: [
      { label: "Front", src: "/images/products/red-floral-sweatshirt.jpg" },
    ],
    description:
      "Cropped crimson fleece sweatshirt featuring white daisy floral detailing along both sleeves, ribbed cuffs, and a relaxed crew neckline.",
    relatedIds: [102, 103, 104],
  },
  {
    id: 102,
    sku: "DRF-W-TRS-102",
    name: "Rust Wide-Leg Cargo Trousers",
    collection: "Women's",
    category: "Trousers",
    garmentType: "pants",
    price: 112.0,
    rating: 4.8,
    reviews: 96,
    availability: "In Stock",
    sizes: ["XS", "S", "M", "L", "XL"],
    defaultSize: "M",
    colors: [
      { name: "Rust", hex: "#A44933" },
    ],
    image: "/images/products/rust-cargo-trousers.jpg",
    gallery: [
      { label: "Front", src: "/images/products/rust-cargo-trousers.jpg" },
    ],
    description:
      "Tailored wide-leg cargo trousers in washed rust cotton twill with structured flap pockets, contrast topstitching, and a high-rise waist.",
    relatedIds: [101, 103, 104],
  },
  {
    id: 103,
    sku: "DRF-W-JKT-103",
    name: "Light Blue Denim Jacket",
    collection: "Women's",
    category: "Jackets",
    garmentType: "jacket",
    isModelPhoto: true,
    price: 138.0,
    rating: 4.9,
    reviews: 148,
    availability: "In Stock",
    sizes: ["XS", "S", "M", "L", "XL"],
    defaultSize: "M",
    colors: [
      { name: "Light Wash", hex: "#9BB8D3" },
    ],
    image: "/images/products/light-blue-denim-jacket.jpg",
    gallery: [
      { label: "Model", src: "/images/products/light-blue-denim-jacket.jpg" },
    ],
    description:
      "Classic light-wash cotton denim jacket with subtle distressed detailing, twin chest flap pockets, and brushed silver-tone button hardware.",
    relatedIds: [101, 102, 104],
  },
  {
    id: 104,
    sku: "DRF-A-SHU-104",
    name: "Cream Metallic-Detail Loafers",
    collection: "Accessories",
    category: "Footwear",
    garmentType: "accessory",
    price: 145.0,
    rating: 4.8,
    reviews: 73,
    availability: "In Stock",
    sizes: ["36", "37", "38", "39", "40", "41"],
    defaultSize: "38",
    colors: [
      { name: "Cream", hex: "#EAE3D5" },
    ],
    image: "/images/products/cream-loafers.jpg",
    gallery: [
      { label: "Side", src: "/images/products/cream-loafers.jpg" },
    ],
    description:
      "Supple cream leather slip-on loafers finished with tonal moccasin stitching, gold-tone bit hardware, and a ribbed cushioned sole.",
    relatedIds: [101, 102, 103],
  },
];

export default products;
