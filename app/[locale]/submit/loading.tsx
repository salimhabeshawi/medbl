import { OwnPoemForm } from "@/components/own-poem-form";
import { ParamSwitch } from "@/components/param-switch";
import { Blank, LoadingView } from "@/components/skeletonize";
import { SubmitPoemForm } from "@/components/submit-poem-form";
import { SubmitChoice, SubmitFormFrame } from "./view";

export default function SubmitLoading() {
  return (
    <LoadingView>
      <ParamSwitch
        name="type"
        cases={{
          own: (
            <Blank>
              <SubmitFormFrame path="own">
                <OwnPoemForm poetId="" categories={[]} />
              </SubmitFormFrame>
            </Blank>
          ),
          other: (
            <Blank>
              <SubmitFormFrame path="other">
                <SubmitPoemForm
                  categories={[]}
                  defaultPoet={{ id: "", name_am: "የህዝብ ግጥም", name_en: "Folk poetry" }}
                />
              </SubmitFormFrame>
            </Blank>
          ),
        }}
        // Nothing here depends on data, so the choice is shown as it is.
        fallback={<SubmitChoice />}
      />
    </LoadingView>
  );
}
