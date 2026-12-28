import "./styles/main.css";

if (
  import.meta.env.DEV &&
  new URLSearchParams(location.search).has("preview")
) {
  await import("./development");
} else {
  const { startInterface } = await import("./ui/production");
  const dispose = startInterface(
    document.querySelector<HTMLElement>("#viewport")!,
  );
  import.meta.hot?.dispose(dispose);
}
