import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";

import Header from "./components/Header";
import BottomNav from "./components/BottomNav";
import Footer from "./components/Footer";
import SearchOverlay from "./components/SearchOverlay";
import CartNotificationDrawer from "./components/CartNotificationDrawer";
import ErrorBoundary from "./components/ErrorBoundary";
import StorageWarning from "./components/StorageWarning";
import EntranceHero from "./components/EntranceHero";
import { useStore } from "./store/useStore";
import { supabaseConfigured } from "./lib/supabase";
import { onAuthChange } from "./lib/authApi";

import Home from "./pages/Home";
import Collection from "./pages/Collection";
import Product from "./pages/Product";
import Cart from "./pages/Cart";
import Checkout from "./pages/Checkout";
import Confirmation from "./pages/Confirmation";
import Wishlist from "./pages/Wishlist";
import Account from "./pages/Account";
import SignIn from "./pages/SignIn";
import ResetPassword from "./pages/ResetPassword";
import AdminLogin from "./pages/AdminLogin";
import Admin from "./pages/Admin";
import Journal from "./pages/Journal";
import JournalPost from "./pages/JournalPost";
import Info from "./pages/Info";
import NotFound from "./pages/NotFound";

const INFO_ROUTES = [
  "shipping",
  "sizing",
  "faq",
  "about",
  "stockists",
  "privacy",
  "terms",
];

export default function App() {
  const location = useLocation();
  const theme = useStore((s) => s.theme);
  const settings = useStore((s) => s.settings);
  const [searchOpen, setSearchOpen] = useState(false);
  const isHome = location.pathname === "/";

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  /* Pull the catalogue, carousel and settings from the database once, on
     boot. Everything renders from the packaged data until this lands, so
     the shop is never blank and never blocks on the network. */
  const loadRemote = useStore((s) => s.loadRemote);
  useEffect(() => {
    void loadRemote();
  }, [loadRemote]);

  /* Supabase holds the session, so the app asks it rather than trusting a
     copy of its own — and keeps listening, because signing out in another
     tab should sign you out here too. */
  const refreshSession = useStore((s) => s.refreshSession);
  const setSession = useStore((s) => s.setSession);
  useEffect(() => {
    if (!supabaseConfigured) return;
    void refreshSession();
    return onAuthChange(setSession);
  }, [refreshSession, setSession]);

  /* Owner-set favicon and document title, applied live. */
  useEffect(() => {
    const href = settings.favicon ?? "/favicon-32.png";
    let link = document.querySelector<HTMLLinkElement>('link[rel="icon"]');
    if (!link) {
      link = document.createElement("link");
      link.rel = "icon";
      document.head.appendChild(link);
    }
    link.href = href;
  }, [settings.favicon]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      {/* Covers everything until the visitor comes through, and is off
          entirely unless the owner has turned it on. */}
      <EntranceHero />

      <StorageWarning />

      {!isHome && settings.bannerEnabled && settings.bannerText.trim() && (
        <div className="utility-banner">{settings.bannerText}</div>
      )}

      <Header floating={isHome} onOpenSearch={() => setSearchOpen(true)} />

      <div className={isHome ? undefined : "page"}>
        <AnimatePresence mode="wait">
          <motion.main
            key={location.pathname}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            style={{ flex: 1, display: "flex", flexDirection: "column" }}
          >
            {/* Scoped to the routed page: a broken product page leaves the
                header, nav and cart drawer usable rather than blanking the
                whole site. Keyed on the path so moving elsewhere clears it. */}
            <ErrorBoundary key={location.pathname}>
            <Routes location={location}>
              <Route path="/" element={<Home />} />
              <Route path="/shop" element={<Navigate to="/shop/all" replace />} />
              <Route path="/shop/:category" element={<Collection />} />
              <Route path="/product/:slug" element={<Product />} />
              <Route path="/cart" element={<Cart />} />
              <Route path="/checkout" element={<Checkout />} />
              <Route path="/confirmation" element={<Confirmation />} />
              <Route path="/journal" element={<Journal />} />
              <Route path="/journal/:slug" element={<JournalPost />} />
              <Route path="/wishlist" element={<Wishlist />} />
              <Route path="/account" element={<Account />} />
              <Route path="/signin" element={<SignIn />} />
              <Route path="/reset-password" element={<ResetPassword />} />
              <Route path="/admin/login" element={<AdminLogin />} />
              <Route path="/admin" element={<Admin />} />
              {INFO_ROUTES.map((r) => (
                <Route key={r} path={`/${r}`} element={<Info />} />
              ))}
              <Route path="*" element={<NotFound />} />
            </Routes>
            </ErrorBoundary>
          </motion.main>
        </AnimatePresence>

        {!isHome && <Footer />}
      </div>

      <BottomNav onOpenSearch={() => setSearchOpen(true)} />
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <CartNotificationDrawer />
    </>
  );
}
