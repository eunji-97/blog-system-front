/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: '모든 소스 파일 간 순환 의존성을 금지한다 (ADR-0001 2.3).',
      from: {},
      to: {
        circular: true,
      },
    },
    {
      name: 'domain-no-other-layers',
      severity: 'error',
      comment:
        'domain 계층은 application, infrastructure, presentation, app 계층을 참조할 수 없다 (ADR-0001 2.3, ADR-0002 2.3).',
      from: { path: '^src/domain/' },
      to: { path: '^src/(application|infrastructure|presentation|app|bootstrap)/' },
    },
    {
      name: 'domain-no-framework-dependencies',
      severity: 'error',
      comment: 'domain 계층은 react, react-native, expo 패키지를 참조할 수 없다 (ADR-0001 2.3).',
      from: { path: '^src/domain/' },
      to: {
        path: 'node_modules/(react|react-dom|react-native|expo|expo-[^/]+)(/|$)',
      },
    },
    {
      name: 'application-no-presentation-or-app',
      severity: 'error',
      comment: 'application 계층은 presentation 또는 app 계층을 참조할 수 없다 (ADR-0001 2.3).',
      from: { path: '^src/application/' },
      to: { path: '^src/(presentation|app|bootstrap)/' },
    },
    {
      name: 'application-no-infrastructure',
      severity: 'error',
      comment: 'application 계층은 infrastructure 계층을 직접 참조할 수 없다 (ADR-0001 2.3).',
      from: { path: '^src/application/' },
      to: { path: '^src/infrastructure/' },
    },
    {
      name: 'presentation-no-infrastructure',
      severity: 'error',
      comment: 'presentation 계층은 infrastructure 계층을 직접 참조할 수 없다 (ADR-0001 2.3).',
      from: { path: '^src/presentation/' },
      to: { path: '^src/(infrastructure|bootstrap)/' },
    },
    {
      name: 'infrastructure-no-presentation-or-app',
      severity: 'error',
      comment: 'infrastructure 계층은 presentation 또는 app 계층을 참조할 수 없다 (ADR-0001 2.3).',
      from: { path: '^src/infrastructure/' },
      to: { path: '^src/(presentation|app|bootstrap)/' },
    },
    {
      name: 'shared-no-layers',
      severity: 'error',
      comment: 'shared 영역은 다른 어떤 계층도 참조할 수 없다 (ADR-0001 2.3, ADR-0002 2.3).',
      from: { path: '^src/shared/' },
      to: { path: '^src/(domain|application|infrastructure|presentation|app|bootstrap)/' },
    },
    {
      name: 'app-only-presentation-or-shared',
      severity: 'error',
      comment:
        'src/app 라우팅 진입 영역은 presentation과 shared만 참조해야 하며 domain, application, infrastructure를 직접 참조할 수 없다 (ADR-0002 2.3).',
      from: { path: '^src/app/' },
      to: { path: '^src/(domain|application|infrastructure)/' },
    },
    {
      name: 'only-root-layout-depends-on-bootstrap',
      severity: 'error',
      comment:
        'src/app/_layout.tsx 외의 라우트 파일은 src/bootstrap/ 컴포지션 루트를 참조할 수 없다 (ADR-0003).',
      from: { path: '^src/app/', pathNot: '^src/app/_layout\\.tsx$' },
      to: { path: '^src/bootstrap/' },
    },
    {
      name: 'bootstrap-no-app',
      severity: 'error',
      comment: 'src/bootstrap/ 컴포지션 루트는 src/app/을 참조할 수 없다 (ADR-0003).',
      from: { path: '^src/bootstrap/' },
      to: { path: '^src/app/' },
    },
    {
      name: 'no-layers-depend-on-app',
      severity: 'error',
      comment: 'src/ 하위 계층은 src/app 디렉터리를 참조할 수 없다 (ADR-0002 2.3).',
      from: { path: '^src/(domain|application|infrastructure|presentation|shared|bootstrap)/' },
      to: { path: '^src/app/' },
    },
  ],
  options: {
    doNotFollow: {
      path: 'node_modules',
    },
    tsPreCompilationDeps: true,
    tsConfig: {
      fileName: 'tsconfig.json',
    },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'require', 'node', 'default'],
      mainFields: ['main', 'types', 'typings'],
    },
    reporterOptions: {
      text: {
        highlightFocused: true,
      },
    },
  },
};
