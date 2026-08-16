import { beforeEach, describe, expect, it } from "vitest";
import { mountMockupEditor } from "./mockupEngine";

describe("mockup editor selection", () => {
  beforeEach(() => {
    localStorage.removeItem?.("ducktility-editor-mock-v4");
  });

  it("does not expose spacer blocks in the add controls", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      expect(host.querySelector('[data-add="spacer"]')).toBeNull();
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("selects a block after canvas settings are active", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      host.querySelector<HTMLElement>("#canvasLayer")?.click();
      expect(host.querySelector("#props")?.textContent).toContain("캔버스");

      const block = host.querySelector<HTMLElement>(".blk");
      expect(block).not.toBeNull();

      block!.dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: 80,
          clientY: 80,
        }),
      );

      expect(host.querySelector("#props")?.textContent).not.toContain(
        "선택 없음",
      );
      expect(host.querySelector("#props")?.textContent).toMatch(
        /문항 블럭|글|이미지/,
      );
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("does not select or drag blocks in preview mode", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      const previewButton = host.querySelector<HTMLElement>("#pvBtn");
      const block = host.querySelector<HTMLElement>(".blk");
      expect(previewButton).not.toBeNull();
      expect(block).not.toBeNull();

      const before = block!.getAttribute("style");
      previewButton!.click();

      block!.dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: 80,
          clientY: 80,
        }),
      );
      window.dispatchEvent(
        new MouseEvent("pointermove", {
          bubbles: true,
          clientX: 180,
          clientY: 180,
        }),
      );
      window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));

      expect(host.querySelector(".selbox")).toBeNull();
      expect(host.querySelector("#props")?.textContent).not.toContain("선택됨");
      expect(
        host.querySelector<HTMLElement>(".blk")?.getAttribute("style"),
      ).toBe(before);
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("multi-selects blocks with shift-click on the canvas", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      let blocks = [...host.querySelectorAll<HTMLElement>(".blk")];
      expect(blocks.length).toBeGreaterThan(1);

      blocks[0].dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: 80,
          clientY: 80,
        }),
      );
      blocks = [...host.querySelectorAll<HTMLElement>(".blk")];
      blocks[1].dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          shiftKey: true,
          clientX: 180,
          clientY: 80,
        }),
      );

      expect(host.querySelectorAll(".selbox")).toHaveLength(2);
      expect(host.querySelector("#props")?.textContent).toContain("2개 선택");
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("zooms with modified wheel gestures and leaves plain wheel alone", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      const stage = host.querySelector<HTMLElement>("#stage");
      const zoomVal = host.querySelector<HTMLElement>("#zoomVal");
      const wrap = host.querySelector<HTMLElement>("#wrap");
      expect(stage).not.toBeNull();
      expect(zoomVal?.textContent).toBe("75%");

      stage!.dispatchEvent(
        new WheelEvent("wheel", { bubbles: true, deltaY: -120 }),
      );
      expect(zoomVal?.textContent).toBe("75%");

      stage!.dispatchEvent(
        new WheelEvent("wheel", { bubbles: true, ctrlKey: true, deltaY: -120 }),
      );
      expect(zoomVal?.textContent).not.toBe("75%");
      expect(wrap?.style.zoom).toBeTruthy();
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("deletes selected layers with command or control plus delete keys", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      let blocks = [...host.querySelectorAll<HTMLElement>(".blk")];
      expect(blocks.length).toBeGreaterThan(2);
      const initialCount = blocks.length;

      blocks[0].dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: 80,
          clientY: 80,
        }),
      );
      blocks = [...host.querySelectorAll<HTMLElement>(".blk")];
      blocks[1].dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          shiftKey: true,
          clientX: 180,
          clientY: 80,
        }),
      );
      expect(host.querySelectorAll(".selbox")).toHaveLength(2);

      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          bubbles: true,
          metaKey: true,
          key: "Backspace",
        }),
      );
      expect(host.querySelectorAll(".blk")).toHaveLength(initialCount - 2);

      blocks = [...host.querySelectorAll<HTMLElement>(".blk")];
      blocks[0].dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: 80,
          clientY: 80,
        }),
      );
      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          bubbles: true,
          ctrlKey: true,
          key: "Delete",
        }),
      );
      expect(host.querySelectorAll(".blk")).toHaveLength(initialCount - 3);
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("undoes property changes after clearing selection", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      host
        .querySelector<HTMLElement>(".qfill")
        ?.closest<HTMLElement>(".blk")
        ?.dispatchEvent(
          new MouseEvent("pointerdown", {
            bubbles: true,
            clientX: 80,
            clientY: 80,
          }),
        );
      const labelInput = host.querySelector<HTMLInputElement>(
        'input[data-k="label.text"]',
      );
      expect(labelInput).not.toBeNull();
      const before = labelInput!.value;

      labelInput!.value = "되돌리기 테스트";
      labelInput!.dispatchEvent(new InputEvent("input", { bubbles: true }));
      host.querySelector<HTMLElement>("#canvasLayer")?.click();
      host.querySelector<HTMLElement>("#undoBtn")?.click();

      host
        .querySelector<HTMLElement>(".qfill")
        ?.closest<HTMLElement>(".blk")
        ?.dispatchEvent(
          new MouseEvent("pointerdown", {
            bubbles: true,
            clientX: 80,
            clientY: 80,
          }),
        );
      expect(
        host.querySelector<HTMLInputElement>('input[data-k="label.text"]')
          ?.value,
      ).toBe(before);
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("undoes property changes with the keyboard shortcut after clearing selection", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      host
        .querySelector<HTMLElement>(".qfill")
        ?.closest<HTMLElement>(".blk")
        ?.dispatchEvent(
          new MouseEvent("pointerdown", {
            bubbles: true,
            clientX: 80,
            clientY: 80,
          }),
        );
      const labelInput = host.querySelector<HTMLInputElement>(
        'input[data-k="label.text"]',
      );
      expect(labelInput).not.toBeNull();
      const before = labelInput!.value;

      labelInput!.value = "단축키 되돌리기 테스트";
      labelInput!.dispatchEvent(new InputEvent("input", { bubbles: true }));
      host.querySelector<HTMLElement>("#canvasLayer")?.click();
      document.dispatchEvent(
        new KeyboardEvent("keydown", {
          bubbles: true,
          metaKey: true,
          key: "z",
        }),
      );

      host
        .querySelector<HTMLElement>(".qfill")
        ?.closest<HTMLElement>(".blk")
        ?.dispatchEvent(
          new MouseEvent("pointerdown", {
            bubbles: true,
            clientX: 80,
            clientY: 80,
          }),
        );
      expect(
        host.querySelector<HTMLInputElement>('input[data-k="label.text"]')
          ?.value,
      ).toBe(before);
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("switches canvas background between solid, gradient, and image", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      host.querySelector<HTMLElement>("#canvasLayer")?.click();
      expect(
        host.querySelector<HTMLElement>("#canvas")?.style.background,
      ).toContain("linear-gradient");
      expect(
        host.querySelector('input[data-k="c:bgGrad.from"]'),
      ).not.toBeNull();
      expect(
        host.querySelector('input[data-k="c:bgGrad.angle"]'),
      ).not.toBeNull();

      host.querySelector<HTMLElement>('[data-bgtype="solid"]')?.click();
      expect(host.querySelector('input[data-k="c:bg"]')).not.toBeNull();
      expect(
        host.querySelector<HTMLElement>("#canvas")?.style.background,
      ).not.toContain("linear-gradient");

      host.querySelector<HTMLElement>('[data-bgtype="gradient"]')?.click();
      expect(
        host.querySelector<HTMLElement>("#canvas")?.style.background,
      ).toContain("linear-gradient");

      host.querySelector<HTMLElement>('[data-bgtype="image"]')?.click();
      expect(
        host.querySelector<HTMLElement>("#canvas")?.style.background,
      ).not.toContain("linear-gradient");
      expect(host.querySelector('[data-act="bgimg"]')).not.toBeNull();
      expect(host.querySelector("#props")?.textContent).not.toContain("PSD");
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("keeps question fill solid-only with a color input", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      const block = host
        .querySelector<HTMLElement>(".qfill")
        ?.closest<HTMLElement>(".blk");
      expect(block).not.toBeNull();
      block!.dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: 80,
          clientY: 80,
        }),
      );

      expect(host.querySelector('input[data-k="fill"]')).not.toBeNull();
      expect(host.querySelector('[data-tog="fillGrad.on"]')).toBeNull();
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("renders lucide icons instead of emoji in editor chrome", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      expect(
        host.querySelector('.fbar button[title="선택"] svg'),
      ).not.toBeNull();
      expect(host.querySelector("#undoBtn svg")).not.toBeNull();
      expect(
        host.querySelector('.addgrid button[data-add="image"] i svg'),
      ).not.toBeNull();
      expect(host.querySelector("#layers .lr .lic svg")).not.toBeNull();
      expect(
        host.querySelector('#layers .lr [data-a="eye"] svg'),
      ).not.toBeNull();
      expect(host.querySelector(".qsrc svg")).not.toBeNull();
      expect(host.textContent).not.toContain("🖼");
      expect(host.textContent).not.toContain("👁");
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("resizes from the top-left handle keeping the opposite corner anchored", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      const block = host
        .querySelector<HTMLElement>(".qfill")
        ?.closest<HTMLElement>(".blk");
      block!.dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: 80,
          clientY: 80,
        }),
      );
      window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));

      const before = { left: block!.style.left, w: block!.style.width };
      const tl = host.querySelector<HTMLElement>('.hd[data-h="tl"]');
      expect(tl).not.toBeNull();
      tl!.dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: 100,
          clientY: 100,
        }),
      );
      window.dispatchEvent(
        new MouseEvent("pointermove", {
          bubbles: true,
          clientX: 70,
          clientY: 70,
        }),
      );
      window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));

      const after = host.querySelector<HTMLElement>(".selbox");
      const blk = [...host.querySelectorAll<HTMLElement>(".blk")].find(
        (b) => b.dataset.id === after?.dataset.sel,
      );
      expect(blk?.style.width).not.toBe(before.w);
      expect(blk?.style.left).not.toBe(before.left);
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("rotates a block with the rotation handle", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      const block = host
        .querySelector<HTMLElement>(".qfill")
        ?.closest<HTMLElement>(".blk");
      block!.dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: 80,
          clientY: 80,
        }),
      );
      window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));

      const rh = host.querySelector<HTMLElement>(".rh[data-r]");
      expect(rh).not.toBeNull();
      rh!.dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: 200,
          clientY: 200,
        }),
      );
      window.dispatchEvent(
        new MouseEvent("pointermove", {
          bubbles: true,
          clientX: 400,
          clientY: 100,
        }),
      );
      window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));

      const id = host.querySelector<HTMLElement>(".selbox")?.dataset.sel;
      const blk = [...host.querySelectorAll<HTMLElement>(".blk")].find(
        (b) => b.dataset.id === id,
      );
      expect(blk?.style.transform).toMatch(/rotate\((?!0deg)/);
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("marquee-selects multiple blocks by dragging on empty canvas", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      const canvas = host.querySelector<HTMLElement>("#canvas");
      canvas!.dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: 5,
          clientY: 5,
        }),
      );
      window.dispatchEvent(
        new MouseEvent("pointermove", {
          bubbles: true,
          clientX: 600,
          clientY: 600,
        }),
      );
      expect(host.querySelector(".mq")).not.toBeNull();
      window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));

      expect(host.querySelectorAll(".selbox").length).toBeGreaterThan(1);
      expect(host.querySelector(".mq")).toBeNull();
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("locked blocks cannot be selected from the canvas", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      const row = host.querySelector<HTMLElement>("#layers .lr");
      const id = row!.dataset.id;
      row!.querySelector<HTMLElement>('[data-a="lock"]')!.click();

      const blk = [...host.querySelectorAll<HTMLElement>(".blk")].find(
        (b) => b.dataset.id === id,
      );
      blk!.dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: 80,
          clientY: 80,
        }),
      );
      window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));
      expect(host.querySelector(".selbox")).toBeNull();

      // 레이어 패널에서는 여전히 선택 가능
      host
        .querySelector<HTMLElement>(`#layers .lr[data-id="${id}"] .lnm`)!
        .click();
      expect(host.querySelector(".selbox")).not.toBeNull();
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("renames a layer by double-clicking its name", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      const nm = host.querySelector<HTMLElement>("#layers .lr .lnm");
      nm!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true }));
      expect(nm!.getAttribute("contenteditable")).toBe("true");
      nm!.textContent = "내가 지은 이름";
      nm!.dispatchEvent(new FocusEvent("blur"));
      expect(host.querySelector("#layers")?.textContent).toContain(
        "내가 지은 이름",
      );
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("supports multi-line text via the props textarea", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      const block = host
        .querySelector<HTMLElement>("[data-txt]")
        ?.closest<HTMLElement>(".blk");
      block!.dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: 80,
          clientY: 80,
        }),
      );
      window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));

      const ta = host.querySelector<HTMLTextAreaElement>(
        'textarea[data-k="text"]',
      );
      expect(ta).not.toBeNull();
      ta!.value = "첫 줄\n둘째 줄";
      ta!.dispatchEvent(new InputEvent("input", { bubbles: true }));

      const id = block!.dataset.id;
      const txt = [...host.querySelectorAll<HTMLElement>(".blk")]
        .find((b) => b.dataset.id === id)
        ?.querySelector("[data-txt]");
      expect(txt?.textContent).toContain("첫 줄");
      expect(txt?.textContent).toContain("둘째 줄");
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("opens multi editing before navigating to the publish flow", () => {
    const host = document.createElement("div");
    document.body.append(host);
    let nextRoute = "";

    const mounted = mountMockupEditor(host, {
      onNavigate: (to) => {
        nextRoute = to;
      },
    });
    try {
      expect(host.querySelector("#pubSheet")).toBeNull();
      host.querySelector<HTMLElement>("#pubBtn")!.click();
      expect(nextRoute).toBe("");
      expect(host.querySelector("#fname")?.textContent).toContain("다인용");
      expect(host.querySelector("#canvas")?.textContent).toContain("셀카");

      host.querySelector<HTMLElement>("#pubBtn")!.click();
      expect(nextRoute).toBe("/publish");
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("does not mount the legacy publish modal in the editor", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host, {
      onNavigate: () => {},
    });
    try {
      expect(host.querySelector("#pubSheet")).toBeNull();
      expect(host.querySelector("#pubNext")).toBeNull();
      expect(host.querySelector("#pubGo")).toBeNull();
      host.querySelector<HTMLElement>("#pubBtn")!.click();
      expect(host.querySelector("#pubSheet")).toBeNull();
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("has PNG download and zoom-to-fit controls", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      expect(host.querySelector("#dlBtn")).not.toBeNull();
      expect(host.querySelector("#fitBtn")).not.toBeNull();

      expect(host.querySelector("#zoomVal")?.textContent).toBe("75%");
      host.querySelector<HTMLElement>('.zoomp button[data-z="-1"]')!.click();
      expect(host.querySelector("#zoomVal")?.textContent).toBe("50%");
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("manages option items on an options-source question", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      const block = host
        .querySelector<HTMLElement>(".qfill")
        ?.closest<HTMLElement>(".blk");
      block!.dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: 80,
          clientY: 80,
        }),
      );
      window.dispatchEvent(new MouseEvent("pointerup", { bubbles: true }));

      // 소스를 선택지로 변경
      const src = host.querySelector<HTMLSelectElement>(
        'select[data-k="source"]',
      );
      src!.value = "options";
      src!.dispatchEvent(new Event("change", { bubbles: true }));
      expect(host.querySelector('[data-act="opt-add"]')).not.toBeNull();

      // 선택지 2개 추가 + 이름 입력
      host.querySelector<HTMLElement>('[data-act="opt-add"]')!.click();
      host.querySelector<HTMLElement>('[data-act="opt-add"]')!.click();
      const inputs = [
        ...host.querySelectorAll<HTMLInputElement>(".optrow input"),
      ];
      expect(inputs).toHaveLength(2);
      inputs[0].value = "보컬";
      inputs[0].dispatchEvent(new InputEvent("input", { bubbles: true }));

      // 캔버스 미리보기에 반영
      const id = block!.dataset.id;
      const blk = [...host.querySelectorAll<HTMLElement>(".blk")].find(
        (b) => b.dataset.id === id,
      );
      expect(blk?.textContent).toContain("선택지 2개 중 선택");
      expect(blk?.querySelectorAll(".optprev img")).toHaveLength(2);
      expect(
        host
          .querySelector<HTMLImageElement>(".optrow img")
          ?.getAttribute("src"),
      ).toBe("/logo.svg");

      // 삭제
      host.querySelector<HTMLElement>('[data-act="opt-del:0"]')!.click();
      expect(host.querySelectorAll(".optrow")).toHaveLength(1);
    } finally {
      mounted.destroy();
      host.remove();
    }
  });

  it("undoes keyboard moves after clearing selection", () => {
    const host = document.createElement("div");
    document.body.append(host);

    const mounted = mountMockupEditor(host);
    try {
      let block = host.querySelector<HTMLElement>(".blk");
      expect(block).not.toBeNull();
      block!.dispatchEvent(
        new MouseEvent("pointerdown", {
          bubbles: true,
          clientX: 80,
          clientY: 80,
        }),
      );
      const before = block!.getAttribute("style");

      document.dispatchEvent(
        new KeyboardEvent("keydown", { bubbles: true, key: "ArrowRight" }),
      );
      host.querySelector<HTMLElement>("#canvasLayer")?.click();
      host.querySelector<HTMLElement>("#undoBtn")?.click();

      block = host.querySelector<HTMLElement>(".blk");
      expect(block?.getAttribute("style")).toBe(before);
    } finally {
      mounted.destroy();
      host.remove();
    }
  });
});
