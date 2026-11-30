import { AuthScreen } from "../src/auth/AuthScreen";
import type { Props } from "./registrer.server";

export default function RegisterPage({ next }: Props) {
  return <AuthScreen mode="register" next={next} />;
}
