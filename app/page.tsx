import { HomeClient } from "./HomeClient";

export default function Home() {
  return <HomeClient bookSecret={process.env.BOOK_SECRET ?? ""} />;
}
