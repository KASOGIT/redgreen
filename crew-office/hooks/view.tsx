import type { ElementTable } from 'claude-code'

import type { Office } from '../types'

import {
  DESKS,
  deskStatus,
  headerText,
  labelOf,
  frameOf,
  sceneOf,
  meterText,
  statusText,
  taskText,
} from './model'
import type { Drawing } from './model'
import { composeDesk, deskSvg, encodeCells } from './scene'

export const rows = (
  { Box, Text }: ElementTable,
  office: Office,
  now: number,
) => (
  <Box flexDirection="column">
    {DESKS.map(([slot, label]) => (
      <Text>{`${label}: ${statusText(office.desks[slot], now)}`}</Text>
    ))}
  </Box>
)

// The ui.press hook in office.tsx takes every press of these buttons; the
// engine only requires an onPress at the bottom of the chain.
const noPress = () => {}

const hotkeyOf = (slot: string) =>
  String(DESKS.findIndex(([one]) => one === slot))

const drawn = (
  office: Office,
  slot: string,
  now: number,
  ticks: number,
  scale: 1 | 2,
) => {
  return composeDesk(slot, sceneOf(office, slot, now), frameOf(ticks, slot), scale)
}

export const pixels = (
  { Box, Button, Raster, Text }: ElementTable<'terminal'>,
  office: Office,
  now: number,
  drawing: Drawing,
  bodyColumns: number,
  ticks: number,
) => {
  const { scale, tasks, lines, info, roster } = drawing
  const width = 16 * scale

  return (
    <Box flexDirection="column">
      <Box key="header">
        <Text>{headerText(office, bodyColumns)}</Text>
      </Box>
      {lines.map(line => (
        <Box flexDirection="row" columnGap={2}>
          {line.map(slot => (
            <Box flexDirection="column" width={width}>
              <Raster
                key={`desk-${slot}`}
                columns={width}
                rows={8 * scale}
                cells={encodeCells(drawn(office, slot, now, ticks, scale))}
              />
              <Button key={`view-${slot}`} hotkey={hotkeyOf(slot)} plain onPress={noPress}>
                {labelOf(slot)}
              </Button>
              <Box key={`status-${slot}`}>
                <Text>{deskStatus(office, slot, now, width)}</Text>
              </Box>
              {info.has(slot) ? (
                <Box key={`meter-${slot}`}>
                  <Text>{meterText(office, slot, now, width)}</Text>
                </Box>
              ) : null}
              {info.has(slot) ? (
                <Box key={`task-${slot}`} flexDirection="column">
                  {taskText(office, slot, now, width, tasks).map(one => (
                    <Text>{one}</Text>
                  ))}
                </Box>
              ) : null}
            </Box>
          ))}
        </Box>
      ))}
      {roster === undefined ? null : (
        <Box key="roster">
          <Text>{roster}</Text>
        </Box>
      )}
    </Box>
  )
}

const CARD_COLUMNS = 20
const SVG_PX = 96

// The desktop app and VS Code: the app cuts each text at the card's width, so
// the texts are asked for whole.
export const cards = (
  { Box, Button, Svg, Text }: ElementTable<'desktop' | 'vscode'>,
  office: Office,
  now: number,
) => (
  <Box flexDirection="column" rowGap={1}>
    <Box key="header">
      <Text>{headerText(office, Infinity)}</Text>
    </Box>
    <Box flexDirection="row" flexWrap="wrap" columnGap={2} rowGap={1}>
      {DESKS.map(([slot, label]) => {
        const look = sceneOf(office, slot, now)
        const hasLines =
          look === 'working' || look === 'waiting' || office.desks[slot]?.result !== undefined

        return (
          <Box flexDirection="column" width={CARD_COLUMNS}>
            <Svg
              source={deskSvg(slot, look, frameOf(0, slot))}
              alt={`${label}: ${look}`}
              width={SVG_PX}
              height={SVG_PX}
              isInteractive={look === 'working'}
            />
            <Button key={`view-${slot}`} hotkey={hotkeyOf(slot)} plain onPress={noPress}>
              {label}
            </Button>
            <Box key={`status-${slot}`}>
              <Text wrap="truncate-end">{deskStatus(office, slot, now, Infinity)}</Text>
            </Box>
            {hasLines ? (
              <Box key={`meter-${slot}`}>
                <Text wrap="truncate-end">{meterText(office, slot, now, Infinity)}</Text>
              </Box>
            ) : null}
            {hasLines ? (
              <Box key={`task-${slot}`}>
                <Text wrap="truncate-end">{taskText(office, slot, now, Infinity, 1)[0]}</Text>
              </Box>
            ) : null}
          </Box>
        )
      })}
    </Box>
  </Box>
)
