Pod::Spec.new do |s|
  s.name           = 'SippWatch'
  s.version        = '1.0.0'
  s.summary        = 'Ponte tra Sipp e Apple Watch'
  s.description    = 'Invia lo stato del giorno all’app per Apple Watch e riceve i bicchieri segnati dal polso.'
  s.author         = ''
  s.homepage       = 'https://docs.expo.dev/modules/'
  s.platforms      = { :ios => '15.1' }
  s.source         = { git: '' }
  s.static_framework = true
  s.swift_version  = '5.9'

  s.dependency 'ExpoModulesCore'
  s.frameworks = 'WatchConnectivity'

  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
  }

  s.source_files = "**/*.{h,m,mm,swift}"
end
