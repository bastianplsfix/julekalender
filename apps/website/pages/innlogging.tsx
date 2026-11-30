import { AuthScreen } from "../src/auth/AuthScreen";
import type { Props } from "./innlogging.server";

export default function LoginPage({ next }: Props) {
  return <AuthScreen mode="login" next={next} />;
}
