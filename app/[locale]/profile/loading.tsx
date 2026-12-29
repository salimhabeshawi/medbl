import { Blank, LoadingView } from "@/components/skeletonize";
import { ProfileView } from "./view";

export default function ProfileLoading() {
  return (
    <LoadingView>
      <Blank>
        <ProfileView
          initial={{ nameAm: "", nameEn: "", birthYear: "", bio: "" }}
          email=""
          googleOnly={false}
          redirectTo={null}
          cameFrom="/home"
        />
      </Blank>
    </LoadingView>
  );
}
