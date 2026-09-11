import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { Accordion, AccordionItem } from "../components/Accordion";

const CONTENT: Record<
  string,
  { title: string; intro: string; sections: { title: string; body: string }[] }
> = {
  shipping: {
    title: "Shipping & Returns",
    intro:
      "Orders are packed in Accra and dispatched within two business days.",
    sections: [
      {
        title: "Domestic delivery",
        body: "Within Ghana, delivery takes 1–3 business days. Free on orders over GH₵1,500, otherwise GH₵60 flat.",
      },
      {
        title: "International delivery",
        body: "5–10 business days depending on destination. Duties and import taxes are the responsibility of the recipient.",
      },
      {
        title: "Returns",
        body: "Unworn pieces with tags attached can be returned within 14 days of delivery. Archive and final-sale pieces are not eligible.",
      },
    ],
  },
  sizing: {
    title: "Size Guide",
    intro:
      "Our apparel is cut boxy and relaxed. If you are between sizes, size down for a closer fit.",
    sections: [
      {
        title: "Tops",
        body: "XS 46cm chest · S 51cm · M 56cm · L 61cm · XL 66cm · XXL 71cm, measured flat across the underarm.",
      },
      {
        title: "Bottoms",
        body: "Waist sizes are true to label in inches. Inseam is 32\" across all sizes with an adjustable ankle cinch.",
      },
      {
        title: "Headwear & accessories",
        body: "Caps and beanies are one size with adjustable or stretch fits. Belts run S 76–86cm, M 86–96cm, L 96–106cm.",
      },
    ],
  },
  faq: {
    title: "FAQ",
    intro: "The questions we get asked most.",
    sections: [
      {
        title: "Do you restock?",
        body: "Rarely. Runs are small and numbered; when a piece sells out it usually moves to the archive rather than returning.",
      },
      {
        title: "Which payment methods do you accept?",
        body: "Credit card, PayPal, Mobile Money (MTN, Telecel, AirtelTigo) and bank transfer.",
      },
      {
        title: "Can I change my order after placing it?",
        body: "Email us within two hours of ordering and we will amend it if the parcel has not been packed.",
      },
      {
        title: "Is this store live?",
        body: "This build is a demonstration storefront. Orders are simulated and no payment is taken.",
      },
    ],
  },
  about: {
    title: "About",
    intro:
      "MAFIA is an acronym: Making Ambitions Flourish In Action. A small-batch label working out of Accra, worn worldwide.",
    sections: [
      {
        title: "The name",
        body: "Making Ambitions Flourish In Action. Everybody has a plan they talk about \u2014 the gap between the people who make it and the people who talk about it is only ever the number of days they put in before anybody clapped. The pieces are built for the days in that gap.",
      },
      {
        title: "The mark",
        body: "Four blades, one M. Each blade is a stroke you have to make yourself. Together they hold a shape; apart they are just sharp edges. It is a reminder, not a costume.",
      },
      {
        title: "The work",
        body: "Heavy fabrics, restrained graphics, and construction that survives daily wear. Every drop is designed, sampled and finished in-house, twenty minutes from where the designs get drawn.",
      },
      {
        title: "The runway",
        body: "The storefront opens on a runway rather than a grid: looks walk toward you, and clicking one brings it forward for a closer read.",
      },
      {
        title: "The community",
        body: "Nearly eighteen thousand people follow the work, most of whom found it through somebody else\u2019s fit. Tag yours @mafiawrldwideonline \u2014 we repost from the tag, not from a shot list.",
      },
    ],
  },
  stockists: {
    title: "Stockists",
    intro: "Where to find the pieces in person.",
    sections: [
      { title: "Accra", body: "Flagship studio, Osu — by appointment." },
      { title: "Lagos", body: "Selected concept stores on Victoria Island." },
      { title: "London", body: "Seasonal pop-ups, announced by newsletter." },
    ],
  },
  privacy: {
    title: "Privacy",
    intro:
      "This demonstration storefront keeps everything on your own device.",
    sections: [
      {
        title: "What is stored",
        body: "Cart contents, wishlist, recently viewed pieces and your theme preference are saved to this browser's local storage and never leave your device. Your account, your orders and the delivery details you give at checkout are stored on our server so we can fulfil the order.",
      },
      {
        title: "What is not stored",
        body: "Nothing is sent to a server. No analytics, no tracking pixels, and no payment data is collected or transmitted.",
      },
    ],
  },
  terms: {
    title: "Terms",
    intro: "The short version.",
    sections: [
      {
        title: "Orders",
        body: "Placing an order in this demonstration store does not create a contract of sale and no goods will be dispatched.",
      },
      {
        title: "Content",
        body: "All imagery, product copy and marks shown belong to their respective owners.",
      },
    ],
  },
};

export default function Info() {
  const { pathname } = useLocation();
  const key = pathname.replace("/", "");
  const content = CONTENT[key] ?? CONTENT.faq;

  useEffect(() => {
    document.title = `${content.title} — MAFIA WORLDWIDE`;
    window.scrollTo(0, 0);
  }, [content.title]);

  return (
    <div className="page-inner" style={{ maxWidth: 820 }}>
      <div className="page-head">
        <div>
          <h1 className="page-title">{content.title}</h1>
          <div className="page-subtitle">{content.intro}</div>
        </div>
      </div>
      <Accordion>
        {content.sections.map((s, i) => (
          <AccordionItem key={s.title} title={s.title} defaultOpen={i === 0}>
            {s.body}
          </AccordionItem>
        ))}
      </Accordion>
    </div>
  );
}
