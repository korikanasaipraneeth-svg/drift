"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { gsap } from "gsap";
import {
  Star,
  ShoppingBag,
  Heart,
  ChevronLeft,
  ChevronRight,
  ZoomIn,
  Check,
} from "lucide-react";
import Navbar from "@/components/layout/Navbar";
import products from "@/data/products";

const COLLECTIONS = ["All", "Men's", "Women's", "Accessories"];

export default function ProductShowcase() {
  const [activeCollection, setActiveCollection] = useState("All");
  const filteredProducts = useMemo(() => {
    if (activeCollection === "All") return products;
    return products.filter((p) => p.collection === activeCollection);
  }, [activeCollection]);

  const [currentIndex, setCurrentIndex] = useState(0);
  const activeProduct = filteredProducts[currentIndex] || products[0];

  const [selectedSize, setSelectedSize] = useState(activeProduct.defaultSize);
  const [selectedColor, setSelectedColor] = useState(activeProduct.colors[0].hex);
  const [galleryIndex, setGalleryIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [imageLoaded, setImageLoaded] = useState(false);
  const [imageError, setImageError] = useState(false);

  const [cartCount, setCartCount] = useState(2);
  const [addedToCart, setAddedToCart] = useState(false);
  const [wishlist, setWishlist] = useState([]);
  const [sizeError, setSizeError] = useState(false);

  const [pointerOffset, setPointerOffset] = useState({ x: 0, y: 0 });
  const stageRef = useRef(null);
  const detailsRef = useRef(null);
  const bgLayerRef = useRef(null);
  const isTransitioningRef = useRef(false);
  const touchStartXRef = useRef(null);

  // Sync defaults when product changes
  useEffect(() => {
    setSelectedSize(activeProduct.defaultSize);
    setSelectedColor(activeProduct.colors[0].hex);
    setGalleryIndex(0);
    setIsZoomed(false);
    setSizeError(false);
  }, [activeProduct]);

  // Reset index when collection filter changes
  const handleCollectionChange = (col) => {
    setActiveCollection(col);
    setCurrentIndex(0);
  };

  const animateProductSwitch = useCallback((direction, nextIdx) => {
    if (isTransitioningRef.current) return;
    isTransitioningRef.current = true;

    const prefersReduced =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReduced || !stageRef.current || !detailsRef.current) {
      setCurrentIndex(nextIdx);
      isTransitioningRef.current = false;
      return;
    }

    const tl = gsap.timeline({
      onComplete: () => {
        isTransitioningRef.current = false;
      },
    });

    tl.to(stageRef.current, {
      x: direction * -48,
      opacity: 0,
      scale: 0.94,
      filter: "blur(6px)",
      duration: 0.28,
      ease: "power2.in",
    })
      .to(
        detailsRef.current,
        {
          y: 12,
          opacity: 0,
          duration: 0.22,
          ease: "power2.in",
        },
        "<"
      )
      .add(() => {
        setCurrentIndex(nextIdx);
      })
      .fromTo(
        stageRef.current,
        { x: direction * 48, opacity: 0, scale: 0.94, filter: "blur(6px)" },
        {
          x: 0,
          opacity: 1,
          scale: 1,
          filter: "blur(0px)",
          duration: 0.42,
          ease: "power3.out",
        }
      )
      .fromTo(
        detailsRef.current,
        { y: 14, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.36, ease: "power3.out" },
        "<0.05"
      );
  }, []);

  const handleNext = useCallback(() => {
    const nextIdx = (currentIndex + 1) % filteredProducts.length;
    animateProductSwitch(1, nextIdx);
  }, [currentIndex, filteredProducts.length, animateProductSwitch]);

  const handlePrev = useCallback(() => {
    const prevIdx =
      (currentIndex - 1 + filteredProducts.length) % filteredProducts.length;
    animateProductSwitch(-1, prevIdx);
  }, [currentIndex, filteredProducts.length, animateProductSwitch]);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === "ArrowRight") handleNext();
      if (e.key === "ArrowLeft") handlePrev();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleNext, handlePrev]);

  // Pointer parallax on left showcase
  const handlePointerMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
    const ny = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
    setPointerOffset({ x: nx, y: ny });
    if (bgLayerRef.current) {
      gsap.to(bgLayerRef.current, {
        x: nx * -14,
        y: ny * -14,
        duration: 0.6,
        ease: "power2.out",
      });
    }
  };

  // Mobile swipe navigation
  const handleTouchStart = (e) => {
    touchStartXRef.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e) => {
    if (touchStartXRef.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartXRef.current;
    touchStartXRef.current = null;
    if (Math.abs(dx) > 55) {
      if (dx < 0) handleNext();
      else handlePrev();
    }
  };

  const handleAddToCart = () => {
    if (!selectedSize) {
      setSizeError(true);
      return;
    }
    setCartCount((c) => c + 1);
    setAddedToCart(true);
    setTimeout(() => setAddedToCart(false), 1800);
  };

  const toggleWishlist = () => {
    setWishlist((prev) =>
      prev.includes(activeProduct.id)
        ? prev.filter((id) => id !== activeProduct.id)
        : [...prev, activeProduct.id]
    );
  };

  const isWishlisted = wishlist.includes(activeProduct.id);
  const relatedProducts = useMemo(
    () =>
      (activeProduct.relatedIds || [])
        .map((id) => products.find((p) => p.id === id))
        .filter(Boolean),
    [activeProduct]
  );

  return (
    <section
      id="shop"
      className="relative w-full min-h-screen bg-[#F7F6F2] text-[#111111] flex flex-col overflow-x-hidden"
    >
      {/* Top Minimalist Navigation */}
      <Navbar cartCount={cartCount} />

      {/* Split-Screen Product Showcase */}
      <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 min-h-[calc(100vh-76px)]">
        {/* LEFT SIDE: Interactive 3D & Gallery Showcase */}
        <div
          onMouseMove={handlePointerMove}
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="lg:col-span-7 relative bg-[#F7F6F2] flex flex-col justify-between p-5 sm:p-8 lg:p-10 min-h-[520px] lg:min-h-full overflow-hidden select-none"
        >
          {/* Subtle Parallax Depth Layer */}
          <div
            ref={bgLayerRef}
            className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-35"
          >
            <div className="w-[420px] h-[420px] sm:w-[560px] sm:h-[560px] rounded-full bg-gradient-to-br from-[#EAE6DC] to-transparent blur-3xl" />
          </div>

          {/* Top Bar: Collection Filter Pills & Mode Controls */}
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {COLLECTIONS.map((col) => (
                <button
                  key={col}
                  onClick={() => handleCollectionChange(col)}
                  className={`px-3 py-1.5 rounded-full text-[11px] font-medium tracking-wider uppercase transition-all ${
                    activeCollection === col
                      ? "bg-[#111111] text-white shadow-sm"
                      : "bg-white/80 text-neutral-600 hover:bg-white hover:text-black border border-neutral-200/70"
                  }`}
                >
                  {col}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={() => setIsZoomed((z) => !z)}
                className={`p-2 rounded-full border transition-all ${
                  isZoomed
                    ? "bg-[#111111] text-white border-[#111111]"
                    : "bg-white/85 text-neutral-700 border-neutral-200 hover:bg-white"
                }`}
                title="Toggle Zoom"
                aria-label="Toggle Zoom"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Center Main 2D Product Image Stage */}
          <div
            ref={stageRef}
            className="relative z-10 flex-1 flex items-center justify-center my-4 min-h-[340px] sm:min-h-[440px]"
          >
            <div className="group relative w-full h-[360px] sm:h-[460px] lg:h-[520px] flex items-center justify-center overflow-hidden rounded-2xl bg-white/60">
              {!imageLoaded && !imageError && (
                <div className="absolute inset-0 animate-pulse bg-neutral-200/60 rounded-2xl" />
              )}
              <img
                key={`${activeProduct.id}-${galleryIndex}`}
                loading="lazy"
                decoding="async"
                src={
                  imageError
                    ? activeProduct.image
                    : activeProduct.gallery?.[galleryIndex]?.src ||
                      activeProduct.image
                }
                alt={`${activeProduct.name} - ${
                  activeProduct.gallery?.[galleryIndex]?.label || "Front"
                }`}
                onLoad={() => setImageLoaded(true)}
                onError={() => {
                  setImageError(true);
                  setImageLoaded(true);
                }}
                onClick={() => setIsZoomed((z) => !z)}
                className={`max-h-full max-w-full transition-all duration-500 cursor-zoom-in ${
                  activeProduct.isModelPhoto
                    ? "w-full h-full object-cover object-top"
                    : "object-contain p-4"
                } ${
                  imageLoaded ? "opacity-100" : "opacity-0"
                } ${
                  isZoomed
                    ? "scale-125 cursor-zoom-out"
                    : "scale-100 group-hover:scale-[1.03]"
                }`}
              />
            </div>
          </div>

          {/* Bottom Navigation: PREV / Indicators / NEXT */}
          <div className="relative z-20 flex items-center justify-between pt-2">
            <button
              onClick={handlePrev}
              className="group flex items-center gap-2 text-xs font-semibold tracking-[0.18em] uppercase text-neutral-700 hover:text-black transition-colors py-2 px-1"
            >
              <ChevronLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
              <span>PREV</span>
            </button>

            {/* Center Indicators */}
            <div className="flex flex-col items-center gap-2">
              {activeProduct.gallery && activeProduct.gallery.length > 1 && (
                <div className="flex items-center gap-1.5">
                  {activeProduct.gallery.map((g, idx) => (
                    <button
                      key={g.label}
                      onClick={() => setGalleryIndex(idx)}
                      className={`px-2.5 py-1 rounded-full text-[10px] font-medium uppercase tracking-wider transition-all ${
                        galleryIndex === idx
                          ? "bg-[#111111] text-white"
                          : "bg-white/80 text-neutral-500 hover:text-black"
                      }`}
                    >
                      {g.label}
                    </button>
                  ))}
                </div>
              )}

              <div className="flex items-center gap-1.5">
                {filteredProducts.slice(0, 8).map((p, idx) => (
                  <button
                    key={p.id}
                    onClick={() =>
                      animateProductSwitch(idx >= currentIndex ? 1 : -1, idx)
                    }
                    aria-label={`Select ${p.name}`}
                    className={`h-1.5 rounded-full transition-all duration-300 ${
                      idx === currentIndex
                        ? "w-6 bg-[#111111]"
                        : "w-1.5 bg-neutral-300 hover:bg-neutral-500"
                    }`}
                  />
                ))}
                {filteredProducts.length > 8 && (
                  <span className="text-[10px] text-neutral-500 font-medium ml-1">
                    {currentIndex + 1}/{filteredProducts.length}
                  </span>
                )}
              </div>
            </div>

            <button
              onClick={handleNext}
              className="group flex items-center gap-2 text-xs font-semibold tracking-[0.18em] uppercase text-neutral-700 hover:text-black transition-colors py-2 px-1"
            >
              <span>NEXT</span>
              <ChevronRight className="w-4 h-4 transition-transform group-hover:translate-x-1" />
            </button>
          </div>
        </div>

        {/* RIGHT SIDE: White Product Information Panel */}
        <div className="lg:col-span-5 bg-white flex flex-col justify-center p-6 sm:p-10 lg:p-14 border-l border-neutral-100">
          <div ref={detailsRef} className="max-w-md w-full mx-auto space-y-6">
            {/* Breadcrumb & SKU */}
            <div className="flex items-center justify-between text-[11px] tracking-[0.18em] uppercase text-neutral-500 font-medium">
              <span>
                HOME &rsaquo; {activeProduct.collection} &rsaquo;{" "}
                {activeProduct.category}
              </span>
              <span className="text-neutral-400">{activeProduct.sku}</span>
            </div>

            {/* Rating & Availability */}
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="flex items-center text-amber-400">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`w-3.5 h-3.5 ${
                        i < Math.round(activeProduct.rating)
                          ? "fill-amber-400 text-amber-400"
                          : "text-neutral-200"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-xs font-medium text-neutral-600">
                  {activeProduct.rating} ({activeProduct.reviews} reviews)
                </span>
              </div>
              <span
                className={`text-[11px] font-medium px-2.5 py-0.5 rounded-full ${
                  activeProduct.availability === "In Stock"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-amber-50 text-amber-700"
                }`}
              >
                {activeProduct.availability}
              </span>
            </div>

            {/* Title & Price */}
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight uppercase text-[#111111]">
                {activeProduct.name}
              </h1>
              <p className="text-xl font-semibold text-[#111111] mt-1.5">
                ${activeProduct.price.toFixed(2)}
              </p>
            </div>

            {/* Size Selector */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className="text-[11px] font-semibold tracking-[0.16em] uppercase text-neutral-500">
                  SELECT SIZE
                </span>
                {sizeError && (
                  <span className="text-xs text-red-500 font-medium">
                    Please select a size
                  </span>
                )}
              </div>
              <div className="flex flex-wrap gap-2">
                {activeProduct.sizes.map((size) => (
                  <button
                    key={size}
                    onClick={() => {
                      setSelectedSize(size);
                      setSizeError(false);
                    }}
                    className={`w-10 h-10 rounded-full text-xs font-semibold transition-all ${
                      selectedSize === size
                        ? "bg-[#111111] text-white shadow-sm scale-105"
                        : "bg-white text-neutral-700 border border-neutral-200 hover:border-black"
                    }`}
                  >
                    {size}
                  </button>
                ))}
              </div>
            </div>

            {/* Colorway Selector */}
            <div>
              <span className="block text-[11px] font-semibold tracking-[0.16em] uppercase text-neutral-500 mb-2.5">
                COLORWAY
              </span>
              <div className="flex items-center gap-3">
                {activeProduct.colors.map((color) => {
                  const isSelected = selectedColor === color.hex;
                  return (
                    <button
                      key={color.hex}
                      onClick={() => setSelectedColor(color.hex)}
                      title={color.name}
                      aria-label={`Select color ${color.name}`}
                      className={`w-8 h-8 rounded-full transition-all flex items-center justify-center ${
                        isSelected
                          ? "ring-2 ring-offset-2 ring-[#111111] scale-105"
                          : "ring-1 ring-neutral-200 hover:scale-105"
                      }`}
                      style={{ backgroundColor: color.hex }}
                    />
                  );
                })}
              </div>
            </div>

            {/* Description */}
            <p className="text-sm text-neutral-600 leading-relaxed">
              {activeProduct.description}
            </p>

            {/* Add to Cart & Wishlist */}
            <div className="flex items-center gap-3 pt-1">
              <button
                onClick={handleAddToCart}
                className={`flex-1 h-13 py-3.5 px-6 rounded-full font-semibold text-xs tracking-[0.16em] uppercase flex items-center justify-between transition-all duration-300 ${
                  addedToCart
                    ? "bg-emerald-600 text-white"
                    : "bg-[#111111] text-white hover:bg-neutral-800 active:scale-[0.99]"
                }`}
              >
                <span className="flex items-center gap-2">
                  {addedToCart ? (
                    <>
                      <Check className="w-4 h-4" />
                      ADDED TO CART
                    </>
                  ) : (
                    "ADD TO CART"
                  )}
                </span>
                <span className="flex items-center gap-2">
                  ${activeProduct.price.toFixed(2)}
                  <ShoppingBag className="w-4 h-4" />
                </span>
              </button>

              <button
                onClick={toggleWishlist}
                aria-label="Toggle Wishlist"
                className={`w-12 h-12 rounded-full border flex items-center justify-center transition-all ${
                  isWishlisted
                    ? "bg-rose-50 border-rose-200 text-rose-500"
                    : "border-neutral-200 text-neutral-600 hover:border-black hover:text-black"
                }`}
              >
                <Heart
                  className={`w-4 h-4 ${isWishlisted ? "fill-rose-500" : ""}`}
                />
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
