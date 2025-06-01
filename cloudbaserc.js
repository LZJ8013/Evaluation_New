const { CloudBaseFramework } = require('@cloudbase/framework-core');

module.exports = {
  envId: '{{envId}}',
  version: '2.0',
  $schema: 'https://framework-1258016615.tcloudbaseapp.com/schema/latest.json',
  functionRoot: './functions',
  functions: [],
  framework: {
    name: 'evaluation',
    plugins: {
      client: {
        use: '@cloudbase/framework-plugin-nextjs',
        inputs: {
          buildCommand: 'npm run build',
          installCommand: 'npm install',
          // 指定Node.js版本
          runtime: 'Nodejs18.15',
          entry: './'
        }
      }
    }
  }
};