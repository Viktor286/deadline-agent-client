interface HeaderProps {
  status: string;
}

export function Header({ status }: HeaderProps) {
  return (
    <header>
      <div>LLM CLI Broadcast PoC</div>
      <div id="status">{status}</div>
    </header>
  );
}
