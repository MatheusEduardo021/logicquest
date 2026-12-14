import type { Reward } from '../../application/rewards'
export function RewardNotice({ reward }: { reward?: Reward }) {
  if (!reward || (!reward.xp && !reward.achievements.length)) return null
  return (
    <div className="reward-notice">
      {reward.xp > 0 && (
        <>
          <strong>+{reward.xp} XP</strong>
          <ul>
            {reward.parts.map((part) => (
              <li key={part.name}>
                {part.name} · +{part.amount}
              </li>
            ))}
          </ul>
        </>
      )}
      {reward.promotion && (
        <p>
          Subiu para o nível {reward.promotion.level} · {reward.promotion.title}
        </p>
      )}
      {reward.achievements.map((name) => (
        <a href="/conquistas" key={name}>
          ★ {name} →
        </a>
      ))}
    </div>
  )
}
