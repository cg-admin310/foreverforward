/**
 * Partner logos we show on the site. Each file comes from the organization's
 * own website (public/images/partners). Add one only with the partner's OK.
 */
export interface PartnerLogo {
  name: string;
  src: string;
  width: number;
  height: number;
  url: string;
}

export const PARTNER_LOGOS: PartnerLogo[] = [
  {
    name: "A New Day Foundation",
    src: "/images/partners/a-new-day-foundation.png",
    width: 230,
    height: 86,
    url: "https://www.anewdayfoundation.net/",
  },
  {
    name: "Data Driven Educators",
    src: "/images/partners/data-driven-educators.png",
    width: 1200,
    height: 257,
    url: "https://www.datadrivenedu.com/",
  },
  {
    name: "Gateway TelNet",
    src: "/images/partners/gateway-telnet.png",
    width: 1200,
    height: 379,
    url: "https://gatewaytelnet.com/",
  },
];

export const partnerLogo = (name: string) => PARTNER_LOGOS.find((p) => p.name === name);
