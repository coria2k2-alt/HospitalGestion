import { useAuth } from '../../context/AuthContext.js'
import { getWhatsAppConfig } from '../../services/whatsappService.js'
import ChatbotWidget from './ChatbotWidget.jsx'
import WhatsAppButton from './WhatsAppButton.jsx'

export default function HospitalWidgets() {
  const { rol } = useAuth()
  const whatsapp = getWhatsAppConfig()

  return (
    <div className="hospital-widgets">
      <ChatbotWidget rol={rol} whatsapp={whatsapp} />
      <WhatsAppButton whatsapp={whatsapp} />
    </div>
  )
}
