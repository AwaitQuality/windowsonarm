import React from "react";
import { Form } from "@/components/ui/form";
import InputField, { InputTextArea } from "@/components/ui/form/input";
import SelectField from "@/components/ui/form/select";
import FormTagPicker from "@/components/ui/form/form-tag-picker";
import FileUploader from "@/components/ui/upload-button";
import {
  Button,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogTitle,
  DialogTrigger,
} from "@fluentui/react-components";
import type { UseFormReturn } from "react-hook-form";
import { CreatePostInput, PENDING_STATUS_ID } from "@/lib/schemas/post";
import { InfoResponse } from "@/lib/backend/response/info/InfoResponse";

interface ContributeFormProps {
  form: UseFormReturn<CreatePostInput>;
  info?: InfoResponse;
  onSubmit: (values: CreatePostInput) => void | Promise<void>;
  onError: (errors: unknown) => void;
  onFileSelect: (file: File | null) => void;
  submitDisabled: boolean;
}

/** Section label inside the form: keeps the long form scannable. */
const Section = ({
  step,
  title,
  children,
}: {
  step: number;
  title: string;
  children: React.ReactNode;
}) => (
  <fieldset className="flex flex-col gap-4">
    <legend className="type-subtitle2 fg1 mb-3 flex items-center gap-2">
      <span className="type-caption1 grid h-6 w-6 place-items-center rounded-full font-semibold"
        style={{ backgroundColor: "var(--colorBrandBackground)", color: "var(--colorNeutralForegroundOnBrand)" }}>
        {step}
      </span>
      {title}
    </legend>
    {children}
  </fieldset>
);

const ContributeForm: React.FC<ContributeFormProps> = ({
  form,
  info,
  onSubmit,
  onError,
  onFileSelect,
  submitDisabled,
}) => (
  <Form {...form}>
    <form onSubmit={form.handleSubmit(onSubmit, onError)}>
      <DialogBody>
        <DialogTitle>Add an app</DialogTitle>
        <DialogContent className={"flex flex-col gap-6"}>
          <p className="text-sm fg3">
            Fill in what you know. If you haven&apos;t tested it on ARM yet,
            pick <strong className="fg1">Ask the community to
            test</strong> — other users will vote on how it runs.
          </p>

          <Section step={1} title="The app">
            <div className={"flex w-full flex-col gap-4 sm:flex-row"}>
              <InputField
                placeholder={"e.g. Photoshop"}
                formControl={form.control}
                label={"App name"}
                name={"title"}
                formItemClassName={"w-full"}
              />
              <InputField
                placeholder={"e.g. Adobe"}
                formControl={form.control}
                label={"Developer / company"}
                name={"company"}
                formItemClassName={"w-full"}
              />
            </div>

            <SelectField
              formControl={form.control}
              label={"Category"}
              name={"categoryId"}
            >
              <option value={""}>Choose a category</option>
              {info?.categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </SelectField>

            <InputTextArea
              placeholder={"What the app does, and anything ARM users should know."}
              formControl={form.control}
              rows={4}
              label={"Description"}
              name={"description"}
              description={"Markdown is supported."}
            />
          </Section>

          <Section step={2} title="Does it run on Windows on ARM?">
            <SelectField
              formControl={form.control}
              label={"Status"}
              name={"status_hint"}
              description={
                "Native = built for ARM. Emulated = runs through Prism emulation. Not sure? Ask the community to test."
              }
            >
              <option value={""}>Choose a status</option>
              <option key={PENDING_STATUS_ID} value={PENDING_STATUS_ID}>
                I&apos;m not sure — ask the community to test
              </option>
              {info?.status
                .filter((s) => s.id >= 0)
                .map((status) => (
                  <option key={status.id} value={status.id}>
                    {status.name} — {status.text}
                  </option>
                ))}
            </SelectField>

            <InputField
              placeholder={"https://example.com"}
              formControl={form.control}
              label={"Community fix or ARM build (optional)"}
              name={"community_url"}
              description="Link to a community-made ARM version or compatibility fix, if there is one."
            />
          </Section>

          <Section step={3} title="Links & extras (optional)">
            <InputField
              placeholder={"https://example.com"}
              formControl={form.control}
              label={"Official website"}
              name={"app_url"}
            />

            <FileUploader onFileSelect={onFileSelect} />

            {info && (
              <FormTagPicker
                formControl={form.control}
                label={"Tags"}
                name={"tags"}
                options={info.tags.map((tag) => tag.name)}
              />
            )}
          </Section>
        </DialogContent>

        <DialogActions className={"mt-2"}>
          <DialogTrigger disableButtonEnhancement>
            <Button appearance="secondary">Cancel</Button>
          </DialogTrigger>
          <Button appearance="primary" type={"submit"} disabled={submitDisabled}>
            Submit app
          </Button>
        </DialogActions>
      </DialogBody>
    </form>
  </Form>
);

export default ContributeForm;
