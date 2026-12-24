import Hero from "@/components/sections/Hero";
import ProductShowcase from "@/components/sections/ProductShowcase";
import PopularPicks from "@/components/sections/PopularPicks";
import IdentityShowcase from "@/components/sections/IdentityShowcase";
import CategoryGrid from "@/components/sections/CategoryGrid";
import FeaturedProduct from "@/components/sections/FeaturedProduct";
import NewArrivals from "@/components/sections/NewArrivals";
import Testimonials from "@/components/sections/Testimonials";
import Footer from "@/components/layout/Footer";

export default function Home() {
  return (
    <main>
      <Hero />
      <ProductShowcase />
      <PopularPicks />
      <IdentityShowcase />
      <CategoryGrid />
      <FeaturedProduct />
      <NewArrivals />
      <Testimonials />
      <Footer />
    </main>
  );
}
