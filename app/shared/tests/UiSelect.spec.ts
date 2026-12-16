import { mount } from "@vue/test-utils";
import { describe, expect, it } from "vitest";
import UiSelect from "../ui/UiSelect.vue";

describe("UiSelect", () => {
  it("matches numeric options and emits the native string value", async () => {
    const wrapper = mount(UiSelect, {
      props: {
        label: "Level",
        modelValue: undefined,
        placeholder: "Choose a level",
        options: [
          { value: 0, label: "Zero" },
          { value: 1, label: "One" },
        ],
      },
    });
    const select = wrapper.get("select");
    expect(select.element.value).toBe("");
    expect(select.get("option").element.disabled).toBe(true);

    await wrapper.setProps({ modelValue: 0 });
    expect(select.element.value).toBe("0");
    await select.setValue("1");
    expect(wrapper.emitted("update:modelValue")).toEqual([["1"]]);
    await wrapper.setProps({ modelValue: "1" });
    expect(select.element.value).toBe("1");
    wrapper.unmount();
  });
});
