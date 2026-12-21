import Tooltip from '@mui/material/Tooltip';
import type { ReactNode } from 'react';

interface MuiTooltipProps {
  message: string;
  children: ReactNode;
  placement?: 'top' | 'bottom' | 'left' | 'right';
}

export default function MuiTooltip({
  message,
  children,
  placement = 'top',
}: MuiTooltipProps) {
  return (
    <Tooltip title={message} placement={placement} arrow>
      {/* Span ensures MUI always receives a valid DOM element for refs/events */}
      <span style={{ display: 'inline-block', cursor: 'help' }}>
        {children}
      </span>
    </Tooltip>
  );
}
