export function FutureSpace() {
  return (
    <div style={{
      flex: 1,
      display: 'flex',
      flexDirection: 'column',
      padding: '16px',
      minHeight: 0,
    }}>
      <div style={{
        fontSize: 9,
        letterSpacing: '0.14em',
        color: '#ddd',
        marginBottom: 12,
      }}>
        RESERVED
      </div>

      <div style={{
        flex: 1,
        border: '1px dashed #ebebeb',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 8,
        minHeight: 0,
      }}>
        <div style={{ fontSize: 9, color: '#e0e0e0', letterSpacing: '0.12em', textAlign: 'center', lineHeight: 2 }}>
          analytics<br />
          insights<br />
          revenue<br />
          strategy
        </div>
      </div>
    </div>
  )
}
