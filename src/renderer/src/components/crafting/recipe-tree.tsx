import { ChevronRight } from 'lucide-react'
import { useCraftingCalculator } from '@renderer/components/crafting/crafting-context.tsx'
import { CraftingCurrency, CraftingItem } from '@renderer/components/crafting/crafting-item.tsx'
import { Coins } from '@renderer/components/ui/coins.tsx'
import { withAllExpanded, withExpanded, withOverride, withTreeMode } from '@shared/crafting/calculator-state.ts'
import type { CalculatedNode, NodeAction, NodeOverride } from '@shared/crafting/types.ts'

const ACTION_LABELS: Readonly<Record<NodeAction, string>> = {
  craft: 'Crafting',
  merchant: 'Merchant',
  buy: 'Trading Post',
  ignore: 'Ignored',
  unavailable: 'Not buyable'
}

interface ActionChoice {
  value: NodeOverride
  label: string
}

function actionChoices(node: Readonly<CalculatedNode>): ActionChoice[] {
  const choices: ActionChoice[] = []
  if (node.canCraft) choices.push({ value: 'craft', label: node.recipe?.source === 'merchant' ? 'Merchant' : 'Craft' })
  if (node.buyPriceEach !== null) choices.push({ value: 'buy', label: 'Buy' })
  choices.push({ value: 'ignore', label: 'Ignore' })
  return choices
}

function selectedChoice(node: Readonly<CalculatedNode>): NodeOverride {
  if (node.action === 'ignore') return 'ignore'
  return node.action === 'craft' || node.action === 'merchant' ? 'craft' : 'buy'
}

function NodeActions({ node, isRoot }: Readonly<{ node: CalculatedNode; isRoot: boolean }>) {
  const { state, update } = useCraftingCalculator()
  const override = state.overrides[node.path]
  const choices = actionChoices(node)
  if (isRoot || choices.length < 2) return null
  return (
    <div className="crafting-node-actions" role="group" aria-label="Craft, buy or ignore">
      {choices.map((choice) => (
        <button
          key={choice.value}
          type="button"
          className="crafting-node-action"
          aria-pressed={selectedChoice(node) === choice.value}
          onClick={() =>
            update((current) => withOverride(current, node.path, override === choice.value ? null : choice.value))
          }
        >
          {choice.label}
        </button>
      ))}
    </div>
  )
}

function TreeNode({ node, depth }: Readonly<{ node: CalculatedNode; depth: number }>) {
  const { state, update, itemRef, currencyRef } = useCraftingCalculator()
  const hasChildren = node.components.length > 0 && (node.action === 'craft' || node.action === 'merchant')
  const isExpanded = hasChildren && state.expanded.includes(node.path)
  const label =
    node.kind === 'currency' ? (
      <CraftingCurrency currency={currencyRef(node.id)} count={node.totalQuantity} />
    ) : (
      <CraftingItem item={itemRef(node.id)} count={node.totalQuantity} />
    )

  return (
    <li className="crafting-node" data-action={node.action}>
      <div className="crafting-node-row">
        {hasChildren ? (
          <button
            type="button"
            className="icon-button crafting-node-toggle"
            aria-expanded={isExpanded}
            aria-label={isExpanded ? 'Collapse' : 'Expand'}
            onClick={() => update((current) => withExpanded(current, node.path, !isExpanded))}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        ) : (
          <span className="crafting-node-toggle" aria-hidden="true" />
        )}
        {label}
        {node.kind === 'item' && (
          <span className="crafting-node-badge" data-action={node.action}>
            {ACTION_LABELS[node.action]}
            {node.action !== 'ignore' && node.action !== 'unavailable' && <Coins copper={node.cost} />}
          </span>
        )}
        {node.usedOwned > 0 && <span className="faint small">{node.usedOwned.toLocaleString()} owned</span>}
        {node.kind === 'item' && <NodeActions node={node} isRoot={depth === 0} />}
      </div>
      {isExpanded && (
        <ul className="crafting-node-children">
          {node.components.map((component) => (
            <TreeNode key={component.path} node={component} depth={depth + 1} />
          ))}
        </ul>
      )}
    </li>
  )
}

export function RecipeTree({ trees }: Readonly<{ trees: readonly CalculatedNode[] }>) {
  const { update } = useCraftingCalculator()
  return (
    <div className="crafting-tree">
      <div className="crafting-link-row">
        <button type="button" className="btn btn--small" onClick={() => update((current) => withAllExpanded(current, trees, true))}>
          Expand all
        </button>
        <button type="button" className="btn btn--small" onClick={() => update((current) => withAllExpanded(current, trees, false))}>
          Collapse all
        </button>
        <span className="crafting-link-divider" aria-hidden="true" />
        <button type="button" className="btn btn--small" onClick={() => update((current) => withTreeMode(current, trees, 'best'))}>
          Best path
        </button>
        <button type="button" className="btn btn--small" onClick={() => update((current) => withTreeMode(current, trees, 'craft'))}>
          Craft all
        </button>
        <button type="button" className="btn btn--small" onClick={() => update((current) => withTreeMode(current, trees, 'buy'))}>
          Buy all
        </button>
      </div>
      <ul className="crafting-node-children crafting-node-children--root">
        {trees.map((tree) => (
          <TreeNode key={tree.path} node={tree} depth={0} />
        ))}
      </ul>
    </div>
  )
}
