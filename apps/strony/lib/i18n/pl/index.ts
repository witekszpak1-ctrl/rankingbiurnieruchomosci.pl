import { apps } from "./apps";
import { common } from "./common";
import { home } from "./home";
import { problems } from "./problems";
import { s3d } from "./s3d";
import { work } from "./work";

/** Polski słownik stron sprzedażowych. Każda strona ma własny plik, żeby prace nad stronami nie wchodziły sobie w drogę. */
export const pl = { common, home, apps, problems, s3d, work };
