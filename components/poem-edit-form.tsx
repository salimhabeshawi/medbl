"use client";

import { keepValues, useFormAction } from "@/components/use-form-action";
import { useEffect, useId, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import type { FormState } from "@/app/actions";
import { updatePoem } from "@/app/[locale]/moderate/(staff)/actions";
import { ActionError } from "@/components/action-error";
import { CategorySelect, type CategorySelectRecord } from "@/components/category-select";
import { LoadingSpinner } from "@/components/loading-spinner";
import { PoetSelect } from "@/components/poet-select";
import { TagInput } from "@/components/tag-input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import type { EditablePoem } from "@/lib/removal";

/** Calls back once per successful save, when the form lives in a sheet. */
export function useSaved(state: FormState, onSaved: () => void) {
  const handled = useRef<FormState | null>(null);
  useEffect(() => {
    if (!state.success || handled.current === state) return;
    handled.current = state;
    onSaved();
  }, [state, onSaved]);
}

/** A moderator's correction of a published poem. */
export function PoemEditForm({
  poem,
  categories,
  onSaved,
}: {
  poem: EditablePoem;
  categories: CategorySelectRecord[];
  onSaved: () => void;
}) {
  const tMod = useTranslations("Moderate");
  const tPoems = useTranslations("Poems");
  const tCommon = useTranslations("Common");
  const field = useId();
  const [state, action, pending] = useFormAction(updatePoem);
  const [poet, setPoet] = useState(poem.poet);
  const [title, setTitle] = useState(poem.title);
  const [body, setBody] = useState(poem.body);
  const [source, setSource] = useState(poem.source);
  const [category, setCategory] = useState(poem.categoryId);
  const [attribution, setAttribution] = useState(poem.attribution);
  useSaved(state, onSaved);

  return (
    <form ref={keepValues} action={action} className="space-y-5">
      <input type="hidden" name="poem_id" value={poem.id} />
      <div className="space-y-2">
        <Label>{tCommon("poet")}</Label>
        <PoetSelect value={poet} onChange={setPoet} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${field}-title`}>{tMod("titleLabel")}</Label>
        <Input id={`${field}-title`} name="title" required value={title} onChange={(e) => setTitle(e.target.value)} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${field}-body`}>{tMod("poemText")}</Label>
        <Textarea
          id={`${field}-body`}
          name="body"
          required
          rows={12}
          value={body}
          onChange={(e) => setBody(e.target.value)}
          className="leading-relaxed whitespace-pre-wrap"
        />
      </div>
      <div className="space-y-2">
        <Label>{tPoems("category")}</Label>
        <CategorySelect categories={categories} required value={category} onValueChange={setCategory} />
      </div>
      <div className="space-y-2">
        <Label>{tMod("tagsSpaceSep")}</Label>
        <TagInput initialTags={poem.tags} />
      </div>
      <div className="space-y-2">
        <Label htmlFor={`${field}-source`}>{tPoems("source")}</Label>
        <Input id={`${field}-source`} name="source" required value={source} onChange={(e) => setSource(e.target.value)} />
      </div>
      {/* A dispute is decided on the reports page. */}
      {poem.attribution === "disputed" ? null : (
        <div className="min-w-0 space-y-2">
          <Label>{tMod("attribution")}</Label>
          <Select name="attribution_status" value={attribution} onValueChange={setAttribution}>
            <SelectTrigger className="h-10 w-full min-w-0" aria-label={tMod("attribution")}>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="community">{tMod("attributionCommunity")}</SelectItem>
              <SelectItem value="verified">{tMod("attributionVerified")}</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}
      {state.error ? (
        <Alert variant="destructive">
          <AlertDescription><ActionError error={state.error} /></AlertDescription>
        </Alert>
      ) : null}
      <Button type="submit" size="lg" disabled={pending} className="w-full sm:w-auto">
        {pending ? <LoadingSpinner /> : null}
        {pending ? tCommon("saving") : tCommon("saveEdits")}
      </Button>
    </form>
  );
}
