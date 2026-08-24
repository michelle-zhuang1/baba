import { Libre_Caslon_Text, Source_Serif_4, Work_Sans } from "next/font/google";

const libreCaslon = Libre_Caslon_Text({
  variable: "--font-headline",
  subsets: ["latin"],
  weight: ["400", "700"],
});

const sourceSerif = Source_Serif_4({
  variable: "--font-body",
  subsets: ["latin"],
});

const workSans = Work_Sans({
  variable: "--font-label",
  subsets: ["latin"],
});

export default function BookLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={`${libreCaslon.variable} ${sourceSerif.variable} ${workSans.variable}`}>
      {children}
    </div>
  );
}
