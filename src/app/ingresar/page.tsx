import { testProfiles } from '@/lib/test-access';
import { SignInPage } from './sign-in';

export default function Page() {
  return <SignInPage profiles={testProfiles()} />;
}
