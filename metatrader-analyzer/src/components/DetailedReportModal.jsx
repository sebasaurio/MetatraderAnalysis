import React from 'react'
import {
  Dialog,
  Button,
  Table,
  Box,
  Flex
} from '@chakra-ui/react'
import { formatCurrency, formatPercent, formatFloat } from '../shared/config/format'

export default function DetailedReportModal({ isOpen, onClose, strategies }) {
    return (
        <Dialog.Root open={isOpen} onOpenChange={(e) => !e.open && onClose()} size="full" scrollBehavior="inside">
            <Dialog.Backdrop backdropFilter="blur(4px)" />
            <Dialog.Positioner>
                <Dialog.Content bg="gray.900" color="white">
                     <Dialog.Header borderBottomWidth="1px" borderColor="whiteAlpha.200" pb={4}>
                         <Flex justify="space-between" align="center">
                            <Dialog.Title fontSize="lg" fontWeight="bold">Reporte Detallado</Dialog.Title>
                            <Dialog.CloseTrigger />
                         </Flex>
                    </Dialog.Header>
                    <Dialog.Body py={6}>
                        <Box overflowX="auto">
                            <Table.Root size="sm" variant="outline">
                                <Table.Header>
                                    <Table.Row>
                                        <Table.ColumnHeader>Estrategia</Table.ColumnHeader>
                                        <Table.ColumnHeader isNumeric>Trades</Table.ColumnHeader>
                                        <Table.ColumnHeader isNumeric>Win Rate</Table.ColumnHeader>
                                        <Table.ColumnHeader isNumeric>Profit Factor</Table.ColumnHeader>
                                        <Table.ColumnHeader isNumeric>Expectancy</Table.ColumnHeader>
                                        <Table.ColumnHeader isNumeric>Net Profit</Table.ColumnHeader>
                                        <Table.ColumnHeader isNumeric>Max DD</Table.ColumnHeader>
                                        <Table.ColumnHeader isNumeric>SQN</Table.ColumnHeader>
                                        <Table.ColumnHeader isNumeric>Avg Win</Table.ColumnHeader>
                                        <Table.ColumnHeader isNumeric>Avg Loss</Table.ColumnHeader>
                                        <Table.ColumnHeader isNumeric>Max Win Streak</Table.ColumnHeader>
                                        <Table.ColumnHeader isNumeric>Max Loss Streak</Table.ColumnHeader>
                                        <Table.ColumnHeader isNumeric>Avg Duration (h)</Table.ColumnHeader>
                                    </Table.Row>
                                </Table.Header>
                                <Table.Body>
                                    {strategies.map(s => (
                                        <Table.Row key={s.strategy}>
                                            <Table.Cell fontWeight="bold">{s.strategy}</Table.Cell>
                                            <Table.Cell isNumeric>{s.total}</Table.Cell>
                                            <Table.Cell isNumeric>{formatPercent(s.winRate)}</Table.Cell>
                                            <Table.Cell isNumeric>{formatFloat(s.profitFactor)}</Table.Cell>
                                            <Table.Cell isNumeric>{formatCurrency(s.expectancy)}</Table.Cell>
                                            <Table.Cell isNumeric color={s.totalNet >= 0 ? "green.300" : "red.300"}>{formatCurrency(s.totalNet)}</Table.Cell>
                                            <Table.Cell isNumeric color="red.300">{formatCurrency(s.maxDrawdown)}</Table.Cell>
                                            <Table.Cell isNumeric>{formatFloat(s.sqn || 0)}</Table.Cell>
                                            <Table.Cell isNumeric>{formatCurrency(s.avgWin)}</Table.Cell>
                                            <Table.Cell isNumeric>{formatCurrency(s.avgLoss)}</Table.Cell>
                                            <Table.Cell isNumeric>{s.maxWinStreak}</Table.Cell>
                                            <Table.Cell isNumeric>{s.maxLossStreak}</Table.Cell>
                                            <Table.Cell isNumeric>{formatFloat(s.avgDurationHours || 0)}</Table.Cell>
                                        </Table.Row>
                                    ))}
                                </Table.Body>
                            </Table.Root>
                        </Box>
                    </Dialog.Body>
                    <Dialog.Footer>
                        <Dialog.ActionTrigger asChild>
                            <Button variant="outline" onClick={onClose}>Cerrar</Button>
                        </Dialog.ActionTrigger>
                    </Dialog.Footer>
                </Dialog.Content>
            </Dialog.Positioner>
        </Dialog.Root>
    )
}
