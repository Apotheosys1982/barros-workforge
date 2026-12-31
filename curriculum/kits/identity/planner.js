const a = document.querySelector('#planned')
const b = document.querySelector('#confirmed')
const result = document.querySelector('output')
function update() {
  for (const field of [a, b]) {
    const valid = /^\d+$/.test(field.value) && Number(field.value) <= 10000
    field.setAttribute('aria-invalid', String(!valid))
  }
  if (document.querySelector('[aria-invalid="true"]')) {
    result.textContent = 'Enter two whole numbers from 0 to 10,000.'
    return
  }
  const gap = Number(a.value) - Number(b.value)
  result.textContent = gap > 0 ? 'Booking shortfall of ' + gap :
    gap < 0 ? 'Bookings exceed the plan by ' + Math.abs(gap) : 'Counts match'
}
for (const field of [a, b]) field.addEventListener('input', update)
document.querySelector('button').addEventListener('click', () => {
  a.value = a.defaultValue
  b.value = b.defaultValue
  update()
})
update()
